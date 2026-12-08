import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const modules = new Map();
function load(filename) {
  if (!existsSync(filename)) return {};
  if (modules.has(filename)) return modules.get(filename);
  const exports = {};
  modules.set(filename, exports);
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(code, { exports, URL, require: id => id.startsWith('.') ? load(resolve(dirname(filename), `${id}.ts`)) : require(id) });
  return exports;
}
const sharing = load(fileURLToPath(new URL('../src/lib/material-sharing.ts', import.meta.url)));
const item = { id: 'pincel-01', name: 'Pincel de precisão', description: 'Para detalhes & acabamento', store: 'Amazon', category: 'pinceis', url: 'https://example.com/product?tag=studio-20&ref=a%2Fb', image: { src: 'https://example.com/photo.jpg', alt: 'Pincel', width: 800, height: 800 } };
let failed = 0;
let checked = 0;
function check(name, run) {
  checked++;
  try { run(); console.log(`PASS ${name}`); }
  catch (error) { failed++; console.error(`FAIL ${name}: ${error.message.slice(0, 350)}`); }
}
check('share links identify the product and replace local-only addresses with the public site', () => {
  assert.equal(sharing.materialShareUrl?.('pincel-01', 'https://studio.example'), 'https://studio.example/r/pincel-01/');
  for (const origin of ['http://127.0.0.1:5182', 'http://localhost:5180', 'http://[::1]:5180', 'https://127.0.0.1:5180']) {
    assert.equal(sharing.materialShareUrl?.('pincel-01', origin), 'https://elden-dragon-studio.pages.dev/r/pincel-01/');
  }
});
check('a changed seller URL preserves the previously shared product address', () => {
  assert.equal(sharing.materialSharePath?.(item.id), '/r/pincel-01/');
  assert.equal(sharing.materialSharePath?.({ ...item, url: 'https://new.example' }.id), '/r/pincel-01/');
});
check('share messages contain the product, seller, own redirect link and affiliate disclosure', () => {
  const message = sharing.materialShareMessage?.(item, 'https://studio.example');
  assert.ok(message?.includes('Pincel de precisão'));
  assert.ok(message.includes('Vendido por: Amazon'));
  assert.ok(message.includes('https://studio.example/r/pincel-01/'));
  assert.match(message, /afiliad/i);
  assert.ok(!message.includes('R$'));
});
check('WhatsApp text has a bold title, compact affiliate footer and no broken emoji characters', () => {
  const message = sharing.materialShareMessage(item, 'http://127.0.0.1:5182');
  assert.ok(message.startsWith('*Pincel de precisão*\n\nVendido por: Amazon\n\n'));
  assert.ok(message.includes('\n\nhttps://elden-dragon-studio.pages.dev/r/pincel-01/\n\n'));
  assert.ok(message.endsWith('_Link de afiliado · Elden Dragon Studio_'));
  assert.doesNotMatch(message, /127\.0\.0\.1|localhost|\uFFFD|[\uD800-\uDFFF]/);
});
check('preview metadata identifies the public product URL and resolves local images to public HTTPS addresses', () => {
  const html = sharing.renderMaterialRedirect({ ...item, image: { ...item.image, src: '/images/pincel.jpg' } }, 'Studio');
  assert.match(html, /property="og:url" content="https:\/\/elden-dragon-studio.pages.dev\/r\/pincel-01\/"/);
  assert.match(html, /property="og:image" content="https:\/\/elden-dragon-studio.pages.dev\/images\/pincel.jpg"/);
});
check('redirect HTML supplies product metadata and navigates to the original affiliate URL', () => {
  const html = sharing.renderMaterialRedirect?.(item, 'Studio');
  assert.ok(html, 'product redirect HTML is missing');
  assert.match(html, /property="og:title" content="Pincel de precisão"/);
  assert.match(html, /property="og:image" content="https:\/\/example.com\/photo.jpg"/);
  assert.match(html, /Para detalhes &amp; acabamento/);
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  let destination;
  runInNewContext(script, { window: { location: { replace: value => { destination = value; } } } });
  assert.equal(destination, 'https://example.com/product?tag=studio-20&ref=a%2Fb');
  assert.match(html, /<noscript><meta http-equiv="refresh"/);
  assert.match(html, /href="https:\/\/example.com\/product\?tag=studio-20&amp;ref=a%2Fb"/);
  assert.ok(!html.includes('/src/main.tsx'));
});
check('hostile catalog text cannot break out of metadata or the redirect script', () => {
  const unsafe = { ...item, name: '"><script>alert(1)</script>', url: 'https://example.com/?q=</script><script>alert(1)</script>' };
  const html = sharing.renderMaterialRedirect?.(unsafe, '"Studio"');
  assert.ok(html);
  assert.equal((html.match(/<script>/g) ?? []).length, 1);
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  let destination;
  runInNewContext(script, { window: { location: { replace: value => { destination = value; } } } });
  assert.equal(destination, unsafe.url);
  assert.match(html, /&quot;&gt;&lt;script&gt;/);
});
check('redirect generation rejects unsafe destinations and IDs that could escape output folders', () => {
  assert.equal(typeof sharing.renderMaterialRedirect, 'function');
  for (const url of ['javascript:alert(1)', 'http://example.com', 'https://user:pass@example.com']) {
    assert.throws(() => sharing.renderMaterialRedirect({ ...item, url }, 'Studio'));
  }
  for (const id of ['../product', 'with/slash', '', '%2e%2e', 'x?url=bad']) {
    assert.throws(() => sharing.materialSharePath(id));
  }
});
const { materialSharingPlugin } = load(fileURLToPath(new URL('../vite.material-sharing.ts', import.meta.url)));
const plugin = materialSharingPlugin();
plugin.configResolved({ root: fileURLToPath(new URL('..', import.meta.url)) });
check('build emits one redirect per catalog product with a scoped unavailable-link page', () => {
  const assets = [];
  plugin.generateBundle.call({ emitFile: asset => { assets.push(asset); } });
  const catalog = JSON.parse(readFileSync(new URL('../src/data/studio.json', import.meta.url), 'utf8'));
  const urls = new Set();
  const expectedPaths = ['r/404.html'];
  for (const item of catalog.materials.items) {
    if (urls.has(item.url.trim())) continue;
    urls.add(item.url.trim());
    expectedPaths.push(`r/${item.id}/index.html`);
  }
  assert.deepEqual(assets.map(asset => asset.fileName).sort(), expectedPaths.sort());
  assert.ok(assets.some(asset => asset.fileName === 'r/404.html' && asset.source.includes('Este link não está disponível')));
  assert.ok(!assets.some(asset => asset.fileName === '404.html'));
  const product = assets.find(asset => asset.fileName === 'r/pincel-keramik/index.html');
  assert.ok(product?.source.includes('Pincel de precisão Keramik'));
  assert.ok(product.source.includes('https://meli.la/1qzLNpi'));
});
check('local shared routes ignore injected destinations and return 404 for unknown IDs', () => {
  let middleware;
  plugin.configureServer({ middlewares: { use: handler => { middleware = handler; } } });
  function request(url) {
    const response = { statusCode: 0, headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
    middleware({ url, method: 'GET' }, response, () => { throw new Error('Shared route fell through to the landing page'); });
    return response;
  }
  const known = request('/r/pincel-keramik/?url=https://other.example');
  assert.equal(known.statusCode, 200);
  assert.ok(known.body.includes('https://meli.la/1qzLNpi'));
  assert.ok(!known.body.includes('https://other.example'));
  const missing = request('/r/unknown-product/');
  assert.equal(missing.statusCode, 404);
  assert.ok(missing.body.includes('Este link não está disponível'));
  assert.ok(!missing.body.includes('/src/main.tsx'));
});
console.log(`\n${checked - failed}/${checked} sharing checks passed`);
if (failed) process.exitCode = 1;
