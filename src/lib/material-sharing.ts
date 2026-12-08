import type { Material } from '../types/studio';
import { isExternalUrl } from './catalog';
import { publicSiteUrl } from '../data/site';

export function materialSharePath(id: string): string {
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) throw new Error('ID de material inválido para compartilhamento.');
  return `/r/${id}/`;
}

export function materialShareUrl(id: string, origin = publicSiteUrl): string {
  const candidate = new URL(origin);
  const hostname = candidate.hostname.replace(/^\[|\]$/g, '');
  const local = hostname === 'localhost' || hostname.endsWith('.localhost') || hostname === '::1' || /^127\./.test(hostname);
  const publicOrigin = candidate.protocol === 'https:' && !local ? candidate.origin : publicSiteUrl;
  return new URL(materialSharePath(id), publicOrigin).href;
}

export function materialShareMessage(item: Material, origin = publicSiteUrl): string {
  return `*${item.name}*\n\nVendido por: ${item.store}\n\n${materialShareUrl(item.id, origin)}\n\n_Link de afiliado · Elden Dragon Studio_`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));
}

export function renderMaterialRedirect(item: Material, brandName: string): string {
  materialSharePath(item.id);
  if (!isExternalUrl(item.url)) throw new Error(`URL de material inválida: ${item.id}`);
  const title = escapeHtml(item.name);
  const description = escapeHtml(`${item.description} Vendido por: ${item.store}.`);
  const destination = escapeHtml(item.url);
  // Never allow catalog text to terminate the script element.
  const scriptUrl = JSON.stringify(item.url).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ${escapeHtml(brandName)}</title>
<meta name="description" content="${description}">
<meta name="robots" content="noindex, follow">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${escapeHtml(brandName)}">
<meta property="og:url" content="${escapeHtml(materialShareUrl(item.id))}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
${item.image ? `<meta property="og:image" content="${escapeHtml(new URL(item.image.src, publicSiteUrl).href)}">
<meta property="og:image:alt" content="${escapeHtml(item.image.alt)}">
<meta property="og:image:width" content="${item.image.width}">
<meta property="og:image:height" content="${item.image.height}">` : ''}
<meta name="twitter:card" content="${item.image ? 'summary_large_image' : 'summary'}">
<script>window.location.replace(${scriptUrl});</script>
<noscript><meta http-equiv="refresh" content="0;url=${destination}"></noscript>
</head>
<body>
<h1>${title}</h1>
<p>Abrindo o produto na ${escapeHtml(item.store)}…</p>
<p><a href="${destination}" rel="sponsored noopener noreferrer">Continuar para a loja</a></p>
<p>Este link pode gerar uma comissão de afiliado para ${escapeHtml(brandName)}.</p>
</body>
</html>`;
}

export function renderUnavailableLink(): string {
  return '<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Link indisponível · Elden Dragon Studio</title></head><body><h1>Este link não está disponível</h1><p>O produto pode ter sido removido ou o endereço está incompleto.</p><a href="/#materiais">Consultar os materiais do Studio</a></body></html>';
}
