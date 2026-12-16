import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import type { Connect, Plugin, ViteDevServer } from 'vite';
import type { Course, CoursePoster, Material, StudioContent } from './src/types/studio';
import { publicSiteUrl } from './src/data/site';
import { isExternalUrl, validateStudioContent } from './src/lib/catalog';
import { findProductPhoto, readProductPhotoUpload } from './vite.product-photos';
import { createPublishBuild } from './vite.publish-build';

const BODY_LIMIT = 12 * 1024 * 1024;
const IMAGE_LIMIT = 8 * 1024 * 1024;
const acceptedImages = new Map<string, { extension: string; signature: (bytes: Buffer) => boolean }>([
  ['image/jpeg', { extension: 'jpg', signature: bytes => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ['image/png', { extension: 'png', signature: bytes => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ['image/webp', { extension: 'webp', signature: bytes => bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' }],
]);

interface CourseSaveRequest {
  course: Course;
  poster: Omit<CoursePoster, 'src'> & { src?: string };
  image?: { dataUrl: string; width: number; height: number };
}

function sendJson(response: import('node:http').ServerResponse, status: number, value: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(value));
}

function isLoopback(value?: string) {
  return value === '127.0.0.1' || value === '::1' || value === '::ffff:127.0.0.1';
}

function isLocalOrigin(value: string | undefined) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ['127.0.0.1', 'localhost', '::1'].includes(url.hostname.replace(/^\[|\]$/g, ''));
  } catch {
    return false;
  }
}

async function readJsonBody(request: import('node:http').IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  let tooLarge = false;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > BODY_LIMIT) {
      tooLarge = true;
      chunks.length = 0;
      continue;
    }
    chunks.push(buffer);
  }
  if (tooLarge) throw Object.assign(new Error('O envio ultrapassa o limite permitido.'), { statusCode: 413 });
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Os dados enviados não estão em um formato válido.'), { statusCode: 400 });
  }
}

function safeSlug(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'banner';
}

async function retryLockedFile(operation: () => Promise<void>) {
  for (const wait of [25, 75, 150, 300]) {
    try {
      await operation();
      return;
    } catch (error) {
      if (!['EPERM', 'EACCES', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
      await delay(wait);
    }
  }
  await operation();
}

async function writeAtomically(filePath: string, value: string | Buffer) {
  const temporaryPath = `${filePath}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporaryPath, value);
    await retryLockedFile(() => fs.rename(temporaryPath, filePath));
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

function writeJsonAtomically(filePath: string, value: StudioContent) {
  return writeAtomically(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function localProductPhotoName(src?: string) {
  if (!src) return;
  try {
    const site = new URL(publicSiteUrl);
    const url = new URL(src, site);
    if (url.origin === site.origin) return url.pathname.match(/^\/images\/products\/([a-z0-9][a-z0-9._-]*\.(?:jpe?g|png|webp))$/i)?.[1];
  } catch { /* A malformed address does not identify a local file. */ }
}

async function removeUnusedProductPhoto(root: string, src: string | undefined, studio: StudioContent) {
  const filename = localProductPhotoName(src);
  if (!filename) return;
  const sources = [
    ...studio.materials.items.map(item => item.image?.src),
    ...studio.hero.images.map(image => image.src),
    ...(studio.gallery?.images.map(image => image.src) ?? []),
  ];
  if (sources.some(source => localProductPhotoName(source)?.toLowerCase() === filename.toLowerCase())) return;

  try {
    const expectedDirectory = path.join(await fs.realpath(root), 'public/images/products');
    const directory = await fs.realpath(expectedDirectory);
    if (path.relative(expectedDirectory, directory)) throw new Error('A pasta de fotos aponta para fora do local esperado.');
    await retryLockedFile(() => fs.unlink(path.join(directory, filename)));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

function assertCourseSave(value: unknown): asserts value is CourseSaveRequest {
  if (!value || typeof value !== 'object') throw Object.assign(new Error('Dados do curso ausentes.'), { statusCode: 400 });
  const body = value as Partial<CourseSaveRequest>;
  if (!body.course || !body.poster || typeof body.course.id !== 'string' || typeof body.poster.courseId !== 'string') {
    throw Object.assign(new Error('Os dados do curso e do cartaz são obrigatórios.'), { statusCode: 400 });
  }
  if (body.course.id !== body.poster.courseId) throw Object.assign(new Error('O cartaz precisa estar associado ao curso.'), { statusCode: 400 });
}

function installLocalAdmin(server: ViteDevServer): Connect.NextHandleFunction {
  const root = server.config.root;
  const studioPath = path.resolve(root, 'src/data/studio.json');
  const imageDirectory = path.resolve(root, 'public/images/courses');
  const productImageDirectory = path.resolve(root, 'public/images/products');
  let previousMutation = Promise.resolve();

  return async (request, response, next) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const isAdminPage = url.pathname === '/admin' || url.pathname === '/admin/';
    const isApi = url.pathname.startsWith('/__local_admin/');
    if (!isAdminPage && !isApi) return next();
    if (!isLoopback(request.socket.remoteAddress) || !isLocalOrigin(request.headers.origin)) {
      return sendJson(response, 403, { error: 'O painel só pode ser usado neste computador.' });
    }

    if (isAdminPage && (request.method === 'GET' || request.method === 'HEAD')) {
      const html = await server.transformIndexHtml('/admin', `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><meta name="robots" content="noindex,nofollow"/><title>Admin · Elden Dragon Studio</title></head><body><div id="root"></div><script type="module" src="/src/admin/index.tsx"></script></body></html>`);
      response.statusCode = 200;
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.setHeader('Cache-Control', 'no-store');
      response.end(request.method === 'HEAD' ? undefined : html);
      return;
    }

    if (!isApi) return sendJson(response, 405, { error: 'Método não permitido.' });
    if (request.method === 'OPTIONS') {
      response.statusCode = 204;
      response.end();
      return;
    }

    let releaseMutation: (() => void) | undefined;
    if (['POST', 'PUT', 'DELETE'].includes(request.method ?? '')) {
      const pending = previousMutation;
      previousMutation = new Promise<void>(resolve => { releaseMutation = resolve; });
      await pending;
    }
    try {
      if (url.pathname === '/__local_admin/studio' && request.method === 'GET') {
        const studio = JSON.parse(await fs.readFile(studioPath, 'utf8')) as StudioContent;
        return sendJson(response, 200, { studio });
      }

      const materialMatch = url.pathname.match(/^\/__local_admin\/materials(?:\/([^/]+))?$/);
      if (materialMatch) {
        if (request.method === 'DELETE' && materialMatch[1]) {
          const id = decodeURIComponent(materialMatch[1]);
          const studio = JSON.parse(await fs.readFile(studioPath, 'utf8')) as StudioContent;
          const product = studio.materials.items.find(item => item.id === id);
          if (!product) return sendJson(response, 404, { error: 'Produto não encontrado.' });
          const items = studio.materials.items.filter(item => item.id !== id);
          const nextStudio: StudioContent = { ...studio, materials: { ...studio.materials, items } };
          const errors = validateStudioContent(nextStudio);
          if (errors.length) return sendJson(response, 400, { error: errors.join('\n') });
          await writeJsonAtomically(studioPath, nextStudio);
          try {
            await removeUnusedProductPhoto(root, product.image?.src, nextStudio);
          } catch (error) {
            await writeJsonAtomically(studioPath, studio);
            const detail = error instanceof Error ? error.message : 'Erro desconhecido.';
            return sendJson(response, 500, { error: `Não foi possível excluir a foto do produto. ${detail}` });
          }
          try {
            await createPublishBuild(root);
            return sendJson(response, 200, { saved: true, built: true, studio: nextStudio });
          } catch (error) {
            const detail = error instanceof Error ? error.message : 'Erro desconhecido.';
            return sendJson(response, 500, { saved: true, built: false, studio: nextStudio, error: `O produto foi excluído dos dados locais, mas não foi possível gerar a versão para publicação. ${detail}` });
          }
        }
        const creating = !materialMatch[1];
        if (request.method !== (creating ? 'POST' : 'PUT')) return sendJson(response, 405, { error: 'Método não permitido.' });
        const body = await readJsonBody(request) as Partial<Record<keyof Material | 'newCategoryName' | 'imageDataUrl', unknown>> | null;
        if (typeof body?.url !== 'string' || !isExternalUrl(body.url.trim())) {
          return sendJson(response, 400, { error: 'Informe um link HTTPS válido, sem usuário ou senha.' });
        }
        const productUrl = body.url.trim();
        const id = creating ? undefined : decodeURIComponent(materialMatch[1]);
        const studio = JSON.parse(await fs.readFile(studioPath, 'utf8')) as StudioContent;
        const existingProduct = studio.materials.items.find(item => item.id === id);
        if (!creating && !existingProduct) return sendJson(response, 404, { error: 'Produto não encontrado.' });
        let product: Material;
        const categories = [...studio.materials.categories];
        if (existingProduct) {
          product = { ...existingProduct, url: productUrl };
        } else {
          if ([body.name, body.store, body.description, body.category].some(value => typeof value !== 'string' || !value.trim())) {
            return sendJson(response, 400, { error: 'Informe nome, loja, descrição e categoria do produto.' });
          }
          const name = (body.name as string).trim();
          let category = (body.category as string).trim();
          if (category === '__other__') {
            if (typeof body.newCategoryName !== 'string' || !body.newCategoryName.trim()) {
              return sendJson(response, 400, { error: 'Informe o nome da outra categoria.' });
            }
            const categoryName = body.newCategoryName.trim();
            const normalizeName = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
            const existingCategory = categories.find(item => normalizeName(item.name) === normalizeName(categoryName));
            category = existingCategory?.id ?? `categoria-${safeSlug(categoryName)}-${randomUUID()}`;
            if (!existingCategory) categories.push({ id: category, name: categoryName });
          }
          if (!categories.some(item => item.id === category)) {
            return sendJson(response, 400, { error: 'Selecione uma categoria cadastrada.' });
          }
          product = { id: `${safeSlug(name)}-${randomUUID()}`, name, store: (body.store as string).trim(),
            description: (body.description as string).trim(), category, url: productUrl };
        }
        if (studio.materials.items.some(item => item.id !== id && item.url.trim() === productUrl)) {
          return sendJson(response, 409, { error: 'Este link já está cadastrado em outro produto.' });
        }
        const hasUpload = body.imageDataUrl !== undefined;
        const photo = hasUpload ? readProductPhotoUpload(body.imageDataUrl)
          : product.image ? undefined : await findProductPhoto(productUrl);
        if (hasUpload && !photo) {
          return sendJson(response, 400, { error: 'Envie uma foto JPEG, PNG ou WebP válida com até 8 MB.' });
        }
        if (!photo && !product.image) {
          return sendJson(response, 422, { error: 'Não foi possível buscar a foto no site da loja. Envie uma foto do produto para continuar.' });
        }
        let photoPath: string | undefined;
        if (photo) {
          const hash = createHash('sha256').update(product.id).update('\0').update(photo.bytes).digest('hex').slice(0, 20);
          const filename = `${safeSlug(product.name)}-${hash}.${photo.extension}`;
          photoPath = path.join(productImageDirectory, filename);
          product.image = { src: `/images/products/${filename}`, alt: product.name, width: photo.width, height: photo.height };
        }
        const nextStudio: StudioContent = {
          ...studio,
          materials: { ...studio.materials, categories, items: creating ? [...studio.materials.items, product]
            : studio.materials.items.map(item => item.id === id ? product : item) },
        };
        const errors = validateStudioContent(nextStudio);
        if (errors.length) return sendJson(response, 400, { error: errors.join('\n') });
        let removeOnFailure: string | undefined;
        if (photoPath && photo) {
          const alreadySaved = await fs.stat(photoPath).then(() => true, error => {
            if (error.code === 'ENOENT') return false;
            throw error;
          });
          await fs.mkdir(productImageDirectory, { recursive: true });
          await writeAtomically(photoPath, photo.bytes);
          if (!alreadySaved) removeOnFailure = photoPath;
        }
        try {
          await writeJsonAtomically(studioPath, nextStudio);
        } catch (error) {
          if (removeOnFailure) await fs.rm(removeOnFailure, { force: true }).catch(() => undefined);
          throw error;
        }
        try {
          await createPublishBuild(root);
          return sendJson(response, 200, { saved: true, built: true, studio: nextStudio });
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'Erro desconhecido.';
          return sendJson(response, 500, { saved: true, built: false, studio: nextStudio, error: `O link foi salvo, mas não foi possível gerar a versão para publicação. ${detail}` });
        }
      }

      const match = url.pathname.match(/^\/__local_admin\/courses(?:\/([^/]+))?$/);
      if (!match) return sendJson(response, 404, { error: 'Recurso local não encontrado.' });

      if (request.method === 'DELETE' && match[1]) {
        const id = decodeURIComponent(match[1]);
        const studio = JSON.parse(await fs.readFile(studioPath, 'utf8')) as StudioContent;
        const nextStudio: StudioContent = {
          ...studio,
          courses: studio.courses.filter(course => course.id !== id),
          hero: { ...studio.hero, images: studio.hero.images.filter(image => image.courseId !== id) },
        };
        if (nextStudio.courses.length === studio.courses.length) return sendJson(response, 404, { error: 'Curso não encontrado.' });
        await writeJsonAtomically(studioPath, nextStudio);
        try {
          await createPublishBuild(root);
          return sendJson(response, 200, { saved: true, built: true, studio: nextStudio });
        } catch (error) {
          return sendJson(response, 500, { saved: true, built: false, studio: nextStudio, error: `Curso removido dos dados locais, mas não foi possível gerar a versão de publicação. ${error instanceof Error ? error.message : ''}` });
        }
      }

      if ((request.method === 'POST' && !match[1]) || (request.method === 'PUT' && match[1])) {
        const body = await readJsonBody(request);
        assertCourseSave(body);
        if (match[1] && body.course.id !== decodeURIComponent(match[1])) return sendJson(response, 400, { error: 'O identificador do curso não corresponde à edição.' });

        const studio = JSON.parse(await fs.readFile(studioPath, 'utf8')) as StudioContent;
        const existingIndex = studio.courses.findIndex(course => course.id === body.course.id);
        if (request.method === 'POST' && existingIndex >= 0) return sendJson(response, 409, { error: 'Já existe um curso com esses dados. Altere a cidade ou a data.' });
        if (request.method === 'PUT' && existingIndex < 0) return sendJson(response, 404, { error: 'Curso não encontrado.' });

        let poster: CoursePoster = { ...body.poster, src: body.poster.src ?? '' };
        if (body.image) {
          const decoded = body.image.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
          if (!decoded) return sendJson(response, 400, { error: 'Envie um banner JPEG, PNG ou WebP válido.' });
          const imageInfo = acceptedImages.get(decoded[1]);
          const imageBytes = Buffer.from(decoded[2], 'base64');
          if (!imageInfo || imageBytes.length > IMAGE_LIMIT || !imageInfo.signature(imageBytes)) return sendJson(response, 400, { error: 'O banner precisa ser JPEG, PNG ou WebP válido e ter até 8 MB.' });
          if (!Number.isInteger(body.image.width) || !Number.isInteger(body.image.height) || body.image.width < 1 || body.image.height < 1 || body.image.width > 10000 || body.image.height > 10000 || body.image.width * body.image.height > 40_000_000) {
            return sendJson(response, 400, { error: 'Não foi possível identificar as dimensões do banner.' });
          }
          const contentHash = createHash('sha256').update(imageBytes).digest('hex').slice(0, 12);
          const filename = `${safeSlug(body.course.id)}-${contentHash}.${imageInfo.extension}`;
          await fs.mkdir(imageDirectory, { recursive: true });
          await fs.writeFile(path.resolve(imageDirectory, filename), imageBytes, { flag: 'w' });
          poster = { ...poster, src: `/images/courses/${filename}`, width: body.image.width, height: body.image.height };
        }
        if (!poster.src) return sendJson(response, 400, { error: 'Selecione um banner para o curso.' });

        const courses = [...studio.courses];
        if (existingIndex >= 0) courses[existingIndex] = body.course;
        else courses.push(body.course);
        const images = [...studio.hero.images];
        const imageIndex = images.findIndex(image => image.courseId === body.course.id);
        if (imageIndex >= 0) images[imageIndex] = poster;
        else images.push(poster);
        const nextStudio: StudioContent = { ...studio, courses, hero: { ...studio.hero, images } };
        const errors = validateStudioContent(nextStudio);
        if (errors.length) return sendJson(response, 400, { error: errors.join('\n') });

        await writeJsonAtomically(studioPath, nextStudio);
        try {
          await createPublishBuild(root);
          return sendJson(response, 200, { saved: true, built: true, studio: nextStudio });
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'Erro desconhecido.';
          return sendJson(response, 500, { saved: true, built: false, studio: nextStudio, error: `Os dados foram salvos, mas não foi possível gerar a versão para publicação. ${detail}` });
        }
      }

      return sendJson(response, 405, { error: 'Método não permitido.' });
    } catch (error) {
      const statusCode = typeof error === 'object' && error && 'statusCode' in error ? Number((error as { statusCode: unknown }).statusCode) : 500;
      return sendJson(response, statusCode || 500, { error: error instanceof Error ? error.message : 'Erro ao processar o painel local.' });
    } finally {
      releaseMutation?.();
    }
  };
}

export function localAdminPlugin(): Plugin {
  return {
    name: 'elden-local-course-admin',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(installLocalAdmin(server));
    },
  };
}
