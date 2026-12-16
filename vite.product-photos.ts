import dns from 'node:dns/promises';
import type { IncomingMessage } from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';

const PHOTO_LIMIT = 8 * 1024 * 1024;
const PAGE_LIMIT = 4 * 1024 * 1024;
const mimeExtensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
type PhotoExtension = typeof mimeExtensions[keyof typeof mimeExtensions];
type Dimensions = { width: number; height: number };
export type ProductPhoto = Dimensions & { bytes: Buffer; extension: PhotoExtension };

function jpegDimensions(bytes: Buffer): Dimensions | undefined {
  let dimensions: Dimensions | undefined;
  let offset = 2;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[++offset];
    if (marker === 0xff) continue;
    if (marker === 0xd9) return;
    offset++;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) return;
    if (marker === 0xda) {
      if (length >= 6 && bytes.lastIndexOf(Buffer.from([0xff, 0xd9])) > offset + length) return dimensions;
      return;
    }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
      dimensions = { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3) };
    }
    offset += length;
  }
}

function pngDimensions(bytes: Buffer): Dimensions | undefined {
  if (bytes.readUInt32BE(8) !== 13 || bytes.toString('latin1', 12, 16) !== 'IHDR') return;
  let hasImageData = false;
  for (let offset = 33; offset + 12 <= bytes.length;) {
    const size = bytes.readUInt32BE(offset);
    if (offset + size + 12 > bytes.length) return;
    const chunk = bytes.toString('latin1', offset + 4, offset + 8);
    if (chunk === 'IDAT' && size > 0) hasImageData = true;
    if (chunk === 'IEND') {
      if (hasImageData && size === 0) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
      return;
    }
    offset += size + 12;
  }
}

function webpDimensions(bytes: Buffer): Dimensions | undefined {
  const end = bytes.readUInt32LE(4) + 8;
  if (end > bytes.length) return;
  let canvas: Dimensions | undefined;
  let frame: Dimensions | undefined;
  for (let offset = 12; offset < end;) {
    if (offset + 8 > end) return;
    const chunk = bytes.toString('latin1', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const data = offset + 8;
    offset = data + size + size % 2;
    if (offset > end) return;
    if (chunk === 'VP8X' && size === 10) {
      canvas = { width: bytes.readUIntLE(data + 4, 3) + 1, height: bytes.readUIntLE(data + 7, 3) + 1 };
    } else if (chunk === 'VP8L' && size > 5 && bytes[data] === 0x2f) {
      const dimensions = bytes.readUInt32LE(data + 1);
      frame = { width: (dimensions & 0x3fff) + 1, height: ((dimensions >>> 14) & 0x3fff) + 1 };
    } else if (chunk === 'VP8 ' && size > 10 && bytes.readUIntBE(data + 3, 3) === 0x9d012a) {
      frame = { width: bytes.readUInt16LE(data + 6) & 0x3fff, height: bytes.readUInt16LE(data + 8) & 0x3fff };
    } else if (chunk === 'ANMF' && size > 30 && canvas) {
      frame = canvas;
    }
  }
  if (frame) return canvas ?? frame;
}

function inspectPhoto(bytes: Buffer): ProductPhoto | undefined {
  if (bytes.length > PHOTO_LIMIT) return;
  let extension: PhotoExtension;
  let dimensions: Dimensions | undefined;
  if (bytes.length >= 33 && bytes.readBigUInt64BE() === 0x89504e470d0a1a0an) {
    extension = 'png';
    dimensions = pngDimensions(bytes);
  } else if (bytes.length >= 20 && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
    extension = 'webp';
    dimensions = webpDimensions(bytes);
  } else if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    extension = 'jpg';
    dimensions = jpegDimensions(bytes);
  } else return;

  if (!dimensions) return;
  const { width, height } = dimensions;
  if (width < 1 || height < 1 || width > 10_000 || height > 10_000 || width * height > 40_000_000) return;
  return { bytes, extension, width, height };
}

export function readProductPhotoUpload(value: unknown): ProductPhoto | undefined {
  if (typeof value !== 'string') return;
  const upload = value.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!upload) return;
  const photo = inspectPhoto(Buffer.from(upload[2], 'base64'));
  if (photo?.extension === mimeExtensions[upload[1] as keyof typeof mimeExtensions]) return photo;
}

const blockedAddresses = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3],
] as const) blockedAddresses.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) {
  blockedAddresses.addSubnet(address, prefix, 'ipv6');
}
const globalIpv6 = new BlockList();
globalIpv6.addSubnet('2000::', 3, 'ipv6');

function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blockedAddresses.check(address, 'ipv4');
  return family === 6 && globalIpv6.check(address, 'ipv6') && !blockedAddresses.check(address, 'ipv6');
}

async function requestPublic(url: URL, accept: string, signal: AbortSignal): Promise<IncomingMessage> {
  if (url.protocol !== 'https:' || url.port || url.username || url.password) throw new Error('Endereço de imagem inválido.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (signal.aborted || !addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error('Endereço público indisponível.');
  }
  return new Promise((resolve, reject) => {
    // Use the validated DNS answer for the connection and the original host for TLS and HTTP.
    const request = https.request(url, {
      hostname: addresses[0].address,
      servername: isIP(host) ? '' : host,
      agent: false,
      signal,
      headers: { Host: url.host, Accept: accept, 'Accept-Encoding': 'identity', 'User-Agent': 'EldenDragonStudio/1.0' },
    }, resolve);
    request.on('error', reject);
    request.end();
  });
}

async function readPublic(url: URL, kind: 'page' | 'photo', signal: AbortSignal) {
  const accept = kind === 'page' ? 'text/html,application/xhtml+xml' : 'image/jpeg,image/png,image/webp';
  const limit = kind === 'page' ? PAGE_LIMIT : PHOTO_LIMIT;
  for (let redirects = 0; redirects <= 6; redirects++) {
    const response = await requestPublic(url, accept, signal);
    if ([301, 302, 303, 307, 308].includes(response.statusCode ?? 0) && response.headers.location) {
      response.destroy();
      url = new URL(response.headers.location, url);
      continue;
    }
    if (response.statusCode !== 200 || (kind === 'page' && !/^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(response.headers['content-type'] ?? ''))) {
      response.destroy();
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of response) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (size + bytes.length > limit) {
        if (kind === 'photo') return;
        chunks.push(bytes.subarray(0, limit - size));
        break;
      }
      chunks.push(bytes);
      size += bytes.length;
    }
    return { bytes: Buffer.concat(chunks), url };
  }
}

const namedEntities: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };

function attributes(markup: string) {
  const tags = new Map<string, string>();
  for (const [, key, doubleQuoted, singleQuoted, bare] of markup.matchAll(/([^\s"'=/>`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    const value = doubleQuoted ?? singleQuoted ?? bare;
    if (value === undefined) continue;
    tags.set(key.toLowerCase(), value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (match, entity: string) => {
      const key = entity.toLowerCase();
      if (!key.startsWith('#')) return namedEntities[key];
      const codePoint = key.startsWith('#x') ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1));
      return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
    }));
  }
  return tags;
}

function structuredPhotos(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(structuredPhotos);
  if (!value || typeof value !== 'object') return [];
  const node = value as Record<string, unknown>;
  if (![node['@type']].flat().some(type => typeof type === 'string' && /(?:^|\/)Product$/.test(type))) {
    return [node['@graph'], node.mainEntity].flatMap(structuredPhotos);
  }
  return [node.image].flat().flatMap(image => {
    if (typeof image === 'string') return [image];
    if (!image || typeof image !== 'object') return [];
    const data = image as Record<string, unknown>;
    return [data.contentUrl, data.url].filter((url): url is string => typeof url === 'string');
  });
}

function endOfStartTag(html: string, offset: number): number | undefined {
  const limit = Math.min(html.length, offset + 8192);
  let quote = '';
  for (let index = offset; index < limit; index++) {
    const character = html[index];
    if (character === '<') return;
    if (quote) {
      if (character === quote) quote = '';
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '>') return index;
  }
}

function advertisedPhotos(html: string): string[] {
  const products: string[] = [];
  const metadata = new Map<string, string[]>();
  const previewKeys = ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src'];
  const retailerPhotos: string[] = [];
  const startTag = /<!--|<(meta|img|link|script|style)\b/gi;
  const scriptEnd = /<\/script\s*>/gi;
  const styleEnd = /<\/style\s*>/gi;
  for (let tag = startTag.exec(html); tag; tag = startTag.exec(html)) {
    if (tag[0] === '<!--') {
      const end = html.indexOf('-->', startTag.lastIndex);
      if (end === -1) break;
      startTag.lastIndex = end + 3;
      continue;
    }
    const offset = startTag.lastIndex;
    const end = endOfStartTag(html, offset);
    if (end === undefined) continue;
    startTag.lastIndex = end + 1;
    const element = tag[1].toLowerCase();
    const tags = attributes(html.slice(offset, end));
    if (element === 'script' || element === 'style') {
      const closeTag = element === 'script' ? scriptEnd : styleEnd;
      closeTag.lastIndex = end + 1;
      const close = closeTag.exec(html);
      if (!close) break;
      startTag.lastIndex = closeTag.lastIndex;
      if (element === 'script' && tags.get('type')?.toLowerCase() === 'application/ld+json') {
        const content = html.slice(end + 1, close.index);
        try { products.push(...structuredPhotos(JSON.parse(content))); } catch { /* Other metadata may still have a photo. */ }
      }
    } else if (element === 'meta') {
      const key = (tags.get('property') ?? tags.get('name') ?? '').toLowerCase();
      const url = tags.get('content');
      const photos = metadata.get(key) ?? [];
      if (url && previewKeys.includes(key) && photos.length < 6) {
        photos.push(url);
        metadata.set(key, photos);
      }
    } else if (element === 'img' && ['landingImage', 'imgBlkFront'].includes(tags.get('id') ?? '')) {
      retailerPhotos.push(tags.get('data-old-hires') ?? '', tags.get('src') ?? '');
    } else if (element === 'link' && tags.get('rel')?.toLowerCase() === 'image_src') {
      retailerPhotos.push(tags.get('href') ?? '');
    }
  }
  const previewPhotos = previewKeys.flatMap(key => metadata.get(key) ?? []);
  return [...new Set([...products, ...retailerPhotos, ...previewPhotos].map(url => url.trim()).filter(Boolean))].slice(0, 6);
}

export async function findProductPhoto(productUrl: string): Promise<ProductPhoto | undefined> {
  const signal = AbortSignal.timeout(12_000);
  const deadline = new Promise<undefined>(resolve => signal.addEventListener('abort', () => resolve(undefined), { once: true }));
  const search = async () => {
    const page = await readPublic(new URL(productUrl), 'page', signal);
    if (!page) return;
    for (const source of advertisedPhotos(page.bytes.toString('utf8'))) {
      if (signal.aborted) return;
      try {
        const image = await readPublic(new URL(source, page.url), 'photo', signal);
        const photo = image && inspectPhoto(image.bytes);
        if (photo) return photo;
      } catch { /* Try the next advertised photo. */ }
    }
  };
  return Promise.race([search().catch(() => undefined), deadline]);
}
