import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { EventEmitter } from 'node:events';
import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { createServer, loadConfigFromFile } from 'vite';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const config = await loadConfigFromFile({ command: 'serve', mode: 'development' }, path.join(projectRoot, 'vite.config.ts'));
assert.ok(config, 'The Vite configuration must load.');
assert.equal(config.dependencies.some(file => file.replaceAll('\\', '/').endsWith('/studio.json')), false,
  'Saving course content must not restart the Vite server while the save request is in progress.');
console.log('PASS saving content does not reload the Vite configuration');

async function copySource(source, target) {
  await fs.mkdir(target, { recursive: true });
  for (const entry of await fs.readdir(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) await copySource(from, to);
    else await fs.copyFile(from, to);
  }
}

function requestJson(port, method, pathname, body) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const request = http.request({ host: '127.0.0.1', port, method, path: pathname,
      headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {},
    }, response => {
      let data = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { data += chunk; });
      response.on('end', () => {
        try { resolve({ status: response.statusCode, body: JSON.parse(data) }); }
        catch (error) { reject(error); }
      });
    });
    request.on('error', reject);
    request.setTimeout(60000, () => request.destroy(new Error('The local save request timed out.')));
    request.end(payload);
  });
}

// Exercise the real API, file writes and production build in an isolated copy.
const tempParent = path.resolve(os.tmpdir());
const fixtureRoot = await fs.mkdtemp(path.join(tempParent, 'elden-admin-save-'));
let server;
const lookup = dns.lookup;
const httpsRequest = https.request;
try {
  await copySource(path.join(projectRoot, 'src'), path.join(fixtureRoot, 'src'));
  for (const file of ['package.json', 'index.html', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.json', 'vite.config.ts', 'vite.local-admin.ts', 'vite.publish-build.ts', 'vite.material-sharing.ts', 'vite.product-photos.ts']) {
    await fs.copyFile(path.join(projectRoot, file), path.join(fixtureRoot, file));
  }
  await fs.symlink(path.join(projectRoot, 'node_modules'), path.join(fixtureRoot, 'node_modules'), 'junction');
  const studioPath = path.join(fixtureRoot, 'src/data/studio.json');
  const initialStudio = JSON.parse(await fs.readFile(studioPath, 'utf8'));
  server = await createServer({ root: fixtureRoot, logLevel: 'error', server: { host: '127.0.0.1', port: 0, open: false } });
  await server.listen();
  const port = server.httpServer.address().port;
  const id = 'regression-test-course';
  const course = { ...initialStudio.courses[0], id, title: 'Workshop · Teste', date: '2028-02-29', depositDeadline: '2028-02-20' };
  const poster = { courseId: id, label: 'Teste', alt: 'Banner de teste', width: 1, height: 1 };
  const image = { dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1cAAAAASUVORK5CYII=', width: 1, height: 1 };
  const imageBytes = Buffer.from(image.dataUrl.split(',')[1], 'base64');
  const fixtureDist = path.join(fixtureRoot, 'dist');
  await fs.mkdir(fixtureDist);
  await fs.writeFile(path.join(fixtureDist, 'index.html'), '<p>Previous publication</p>');
  const rename = fs.rename;
  let result;
  try {
    // Reproduce the Windows/OneDrive error while keeping real file writes and builds.
    fs.rename = async (source, destination) => {
      if (path.resolve(source) === fixtureDist) {
        throw Object.assign(new Error('EPERM: the dist directory cannot be renamed'), { code: 'EPERM' });
      }
      return rename(source, destination);
    };
    result = await requestJson(port, 'POST', '/__local_admin/courses', { course, poster, image });
  } finally {
    fs.rename = rename;
  }
  assert.equal(result.status, 200, result.body.error);
  assert.equal(result.body.saved, true);
  assert.equal(result.body.built, true);
  const savedStudio = JSON.parse(await fs.readFile(studioPath, 'utf8'));
  assert.equal(savedStudio.courses.find(item => item.id === id)?.date, '2028-02-29');
  const savedPoster = savedStudio.hero.images.find(item => item.courseId === id);
  assert.ok(savedPoster?.src.startsWith('/images/courses/'));
  assert.ok((await fs.stat(path.join(fixtureRoot, 'public', savedPoster.src))).size > 0);
  assert.ok((await fs.stat(path.join(fixtureRoot, 'dist/index.html'))).size > 0);
  assert.doesNotMatch(await fs.readFile(path.join(fixtureRoot, 'dist/index.html'), 'utf8'), /Previous publication/);
  const sharedProduct = await fs.readFile(path.join(fixtureRoot, 'dist/r/pincel-keramik/index.html'), 'utf8');
  assert.match(sharedProduct, /property="og:title"/);
  assert.ok(sharedProduct.includes('https://meli.la/1qzLNpi'));
  const refreshed = await requestJson(port, 'GET', '/__local_admin/studio');
  assert.equal(refreshed.body.studio.courses.some(item => item.id === id), true);
  console.log('PASS saving a course and banner builds dist even when Windows blocks renaming the output directory');

  const product = savedStudio.materials.items[0];
  const newUrl = 'https://example.com/produto?tag=studio-20&ref=novo%2Flink';
  const edited = await requestJson(port, 'PUT', `/__local_admin/materials/${encodeURIComponent(product.id)}`, { url: `  ${newUrl}  `, name: 'Must be ignored', id: 'must-be-ignored' });
  assert.equal(edited.status, 200, edited.body.error);
  assert.equal(edited.body.saved, true);
  assert.equal(edited.body.built, true);
  const expectedStudio = JSON.parse(JSON.stringify(savedStudio));
  expectedStudio.materials.items[0].url = newUrl;
  assert.deepEqual(edited.body.studio, expectedStudio);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  const redirect = await fs.readFile(path.join(fixtureRoot, `dist/r/${product.id}/index.html`), 'utf8');
  assert.ok(redirect.includes(newUrl.replaceAll('&', '&amp;')));
  const current = await requestJson(port, 'GET', '/__local_admin/studio');
  assert.deepEqual(current.body.studio, expectedStudio);
  console.log('PASS editing a product link preserves its ID and other data and rebuilds the shared redirect');

  for (const url of ['', 'http://example.com', 'javascript:alert(1)', 'https://user:password@example.com', null, 42]) {
    const invalid = await requestJson(port, 'PUT', `/__local_admin/materials/${product.id}`, { url });
    assert.equal(invalid.status, 400, `Must reject ${url}`);
    assert.equal(invalid.body.saved, undefined);
  }
  const duplicate = await requestJson(port, 'PUT', `/__local_admin/materials/${product.id}`, { url: expectedStudio.materials.items[1].url });
  assert.equal(duplicate.status, 409);
  const missing = await requestJson(port, 'PUT', '/__local_admin/materials/not-found', { url: newUrl });
  assert.equal(missing.status, 404);
  const unsupported = await requestJson(port, 'PATCH', `/__local_admin/materials/${product.id}`);
  assert.equal(unsupported.status, 405);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  console.log('PASS invalid, duplicate and unknown product links leave the saved catalog unchanged');

  const newProduct = { name: '  Pincel novo  ', store: '  Loja de teste  ', category: expectedStudio.materials.categories[0].id,
    description: '  Para detalhes da miniatura.  ', url: '  https://example.com/pincel-novo?tag=studio-20&ref=a%2Fb  ', id: '../invalid-id' };
  const webpBytes = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
  const fetched = [];
  dns.lookup = async (hostname, options) => {
    assert.ok(['example.com', 'image.example.com'].includes(hostname), `Unexpected DNS lookup of ${hostname}`);
    assert.equal(options.all, true);
    return [{ address: '93.184.216.34', family: 4 }];
  };
  https.request = (url, options, callback) => {
    assert.equal(options.hostname, '93.184.216.34');
    assert.equal(options.servername, url.hostname);
    const request = new EventEmitter();
    request.end = () => {
      const target = `${url.hostname}${url.pathname}${url.search}`;
      fetched.push(target);
      const [status, headers, body] = {
        'example.com/pincel-novo?tag=studio-20&ref=a%2Fb': [302, { location: '/anuncio' }, ''],
        'example.com/anuncio': [200, { 'content-type': 'text/html' }, `<meta content='https://image.example.com/pincel.png?x=1&amp;y=2' property="og:image">`],
        'image.example.com/pincel.png?x=1&y=2': [200, { 'content-type': 'image/png' }, imageBytes],
        'example.com/private': [302, { location: 'https://127.0.0.1/image.png' }, ''],
        'example.com/no-photo': [200, { 'content-type': 'text/html' }, '<title>Sem foto</title>'],
        'example.com/reuse-category': [200, { 'content-type': 'text/html' }, '<script type="application/ld+json">{"@graph":[{"@type":"Product","image":"/photo.webp"}]}</script>'],
        'example.com/photo.webp': [200, { 'content-type': 'image/webp' }, webpBytes],
      }[target] ?? [404, {}, ''];
      queueMicrotask(() => callback(Object.assign(Readable.from([Buffer.from(body)]), { statusCode: status, headers })));
    };
    return request;
  };
  let wasLocked = false;
  let creations;
  try {
    fs.rename = async (source, destination) => {
      if (destination === studioPath && !wasLocked) {
        wasLocked = true;
        throw Object.assign(new Error('The catalog is temporarily locked by Windows.'), { code: 'EPERM' });
      }
      return rename(source, destination);
    };
    creations = await Promise.all([
      requestJson(port, 'POST', '/__local_admin/materials', newProduct),
      requestJson(port, 'POST', '/__local_admin/materials', newProduct),
    ]);
  } finally {
    fs.rename = rename;
  }
  assert.equal(wasLocked, true);
  assert.deepEqual(creations.map(result => result.status).sort(), [200, 409], JSON.stringify(creations.map(result => result.body.error)));
  const created = creations.find(result => result.status === 200);
  assert.equal(created.body.saved, true);
  assert.equal(created.body.built, true);
  const added = created.body.studio.materials.items.at(-1);
  assert.match(added.id, /^pincel-novo-[a-f0-9-]+$/);
  assert.equal(expectedStudio.materials.items.some(item => item.id === added.id), false);
  assert.match(added.image?.src ?? '', /^\/images\/products\/[a-z0-9-]+\.png$/);
  assert.deepEqual(added.image, { src: added.image.src, alt: 'Pincel novo', width: 1, height: 1 });
  assert.deepEqual(added, { id: added.id, name: 'Pincel novo', store: 'Loja de teste', category: newProduct.category,
    description: 'Para detalhes da miniatura.', url: 'https://example.com/pincel-novo?tag=studio-20&ref=a%2Fb', image: added.image });
  assert.deepEqual(fetched, ['example.com/pincel-novo?tag=studio-20&ref=a%2Fb', 'example.com/anuncio', 'image.example.com/pincel.png?x=1&y=2']);
  for (const directory of ['public', 'dist']) {
    assert.deepEqual(await fs.readFile(path.join(fixtureRoot, directory, added.image.src)), imageBytes);
  }
  expectedStudio.materials.items.push(added);
  assert.deepEqual(created.body.studio, expectedStudio);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  const addedRedirect = await fs.readFile(path.join(fixtureRoot, `dist/r/${added.id}/index.html`), 'utf8');
  assert.ok(addedRedirect.includes(added.url.replaceAll('&', '&amp;')));
  assert.ok(addedRedirect.includes('Pincel novo'));
  assert.ok(addedRedirect.includes(`property="og:image" content="https://elden-dragon-studio.pages.dev${added.image.src}"`));
  console.log('PASS adding a product imports its image through a redirect, saves it locally and builds its shared page');

  for (const url of ['https://example.com/no-photo', 'https://example.com/private', 'https://[::1]/photo']) {
    const noPhoto = await requestJson(port, 'POST', '/__local_admin/materials', { ...newProduct, url });
    assert.equal(noPhoto.status, 422);
    assert.match(noPhoto.body.error, /envie uma foto/i);
  }
  assert.deepEqual(fetched.slice(3), ['example.com/no-photo', 'example.com/private']);
  for (const invalidBytes of [Buffer.from('invalid'), imageBytes.subarray(0, 33)]) {
    const invalidPhoto = await requestJson(port, 'POST', '/__local_admin/materials', {
      ...newProduct, url: 'https://example.com/no-photo', imageDataUrl: `data:image/png;base64,${invalidBytes.toString('base64')}`,
    });
    assert.equal(invalidPhoto.status, 400);
  }
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  console.log('PASS missing photos and private destinations require an upload without changing the catalog');

  for (const body of [null, {}, { ...newProduct, name: ' ' }, { ...newProduct, store: 42 },
    { ...newProduct, description: '' }, { ...newProduct, category: 'unknown' }, { ...newProduct, url: 'http://example.com' }]) {
    const invalid = await requestJson(port, 'POST', '/__local_admin/materials', body);
    assert.equal(invalid.status, 400, JSON.stringify(body));
  }
  const repeated = await requestJson(port, 'POST', '/__local_admin/materials', newProduct);
  assert.equal(repeated.status, 409);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  console.log('PASS incomplete products, unknown categories and duplicate URLs cannot change the catalog');

  const addedPhoto = path.join(fixtureRoot, 'public', added.image.src);
  const unlink = fs.unlink;
  try {
    fs.unlink = async (file, ...options) => {
      if (path.resolve(file) === addedPhoto) throw Object.assign(new Error('Failed to remove product photo.'), { code: 'EPERM' });
      return unlink(file, ...options);
    };
    const failedDelete = await requestJson(port, 'DELETE', `/__local_admin/materials/${added.id}`);
    assert.equal(failedDelete.status, 500);
    assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
    assert.deepEqual(await fs.readFile(addedPhoto), imageBytes);
  } finally {
    fs.unlink = unlink;
  }
  const removed = await requestJson(port, 'DELETE', `/__local_admin/materials/${added.id}`);
  assert.equal(removed.status, 200, removed.body.error);
  assert.equal(removed.body.saved, true);
  assert.equal(removed.body.built, true);
  expectedStudio.materials.items = expectedStudio.materials.items.filter(item => item.id !== added.id);
  assert.deepEqual(removed.body.studio, expectedStudio);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  await assert.rejects(fs.stat(path.join(fixtureRoot, `dist/r/${added.id}/index.html`)), { code: 'ENOENT' });
  await assert.rejects(fs.stat(addedPhoto), { code: 'ENOENT' });
  await assert.rejects(fs.stat(path.join(fixtureRoot, 'dist', added.image.src)), { code: 'ENOENT' });
  assert.ok((await fs.stat(path.join(fixtureRoot, `dist/r/${product.id}/index.html`))).size > 0);
  const alreadyRemoved = await requestJson(port, 'DELETE', `/__local_admin/materials/${added.id}`);
  assert.equal(alreadyRemoved.status, 404);
  const deleteCollection = await requestJson(port, 'DELETE', '/__local_admin/materials');
  assert.equal(deleteCollection.status, 405);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  console.log('PASS deleting a product removes its photo and redirect and rolls back the catalog if the photo cannot be removed');

  const customProduct = { ...newProduct, store: '  Outra loja  ', category: '__other__', newCategoryName: '  Ferramentas especiais  ',
    url: 'https://example.com/no-photo', imageDataUrl: image.dataUrl };
  for (const newCategoryName of [undefined, '', '  ', 42]) {
    const invalid = await requestJson(port, 'POST', '/__local_admin/materials', { ...customProduct, newCategoryName });
    assert.equal(invalid.status, 400);
  }
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  const custom = await requestJson(port, 'POST', '/__local_admin/materials', customProduct);
  assert.equal(custom.status, 200, custom.body.error);
  assert.equal(custom.body.built, true);
  const category = custom.body.studio.materials.categories.at(-1);
  assert.equal(category.name, 'Ferramentas especiais');
  assert.match(category.id, /^[a-z0-9-]+$/);
  const customItem = custom.body.studio.materials.items.at(-1);
  assert.equal(customItem.category, category.id);
  assert.equal(customItem.store, 'Outra loja');
  assert.deepEqual(await fs.readFile(path.join(fixtureRoot, 'dist', customItem.image.src)), imageBytes);
  assert.deepEqual(fetched.slice(3), ['example.com/no-photo', 'example.com/private'], 'A supplied file skips the automatic image request');
  expectedStudio.materials.categories.push(category);
  expectedStudio.materials.items.push(customItem);
  assert.deepEqual(custom.body.studio, expectedStudio);
  assert.deepEqual(JSON.parse(await fs.readFile(studioPath, 'utf8')), expectedStudio);
  const reused = await requestJson(port, 'POST', '/__local_admin/materials', { ...customProduct, newCategoryName: 'FERRÁMENTAS ESPECIAIS',
    url: 'https://example.com/reuse-category', imageDataUrl: undefined });
  assert.equal(reused.status, 200, reused.body.error);
  assert.deepEqual(reused.body.studio.materials.categories, expectedStudio.materials.categories);
  const reusedItem = reused.body.studio.materials.items.at(-1);
  assert.equal(reusedItem.category, category.id);
  assert.match(reusedItem.image.src, /\.webp$/);
  assert.equal(reusedItem.image.width, 1);
  assert.equal(reusedItem.image.height, 1);
  assert.deepEqual(await fs.readFile(path.join(fixtureRoot, 'dist', reusedItem.image.src)), webpBytes);
  console.log('PASS Other saves a custom store and category, requires a name and reuses matching categories');

  const sharedPhotoStudio = reused.body.studio;
  sharedPhotoStudio.materials.items.at(-1).image = customItem.image;
  await fs.writeFile(studioPath, JSON.stringify(sharedPhotoStudio));
  const deleteShared = await requestJson(port, 'DELETE', `/__local_admin/materials/${customItem.id}`);
  assert.equal(deleteShared.status, 200, deleteShared.body.error);
  assert.equal(deleteShared.body.studio.materials.items.at(-1).image.src, customItem.image.src);
  assert.deepEqual(await fs.readFile(path.join(fixtureRoot, 'public', customItem.image.src)), imageBytes);
  assert.deepEqual(await fs.readFile(path.join(fixtureRoot, 'dist', customItem.image.src)), imageBytes);
  console.log('PASS deleting a product preserves an image that another product still uses');

  const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' }, path.join(fixtureRoot, 'vite.config.ts'));
  const validator = loaded.config.plugins.find(plugin => plugin?.name === 'validate-studio-content');
  await fs.writeFile(studioPath, JSON.stringify({ ...savedStudio, courses: [{ ...course, date: '2028-02-31' }] }));
  assert.throws(() => validator.buildStart.call({ error(message) { throw new Error(message); } }), /Data inválida/);
  console.log('PASS content validation reads current data after the configuration has loaded');
} finally {
  dns.lookup = lookup;
  https.request = httpsRequest;
  await server?.close();
  if (!path.resolve(fixtureRoot).startsWith(tempParent + path.sep) || !path.basename(fixtureRoot).startsWith('elden-admin-save-')) {
    throw new Error('Refusing to clean a directory outside the test fixture.');
  }
  await fs.unlink(path.join(fixtureRoot, 'node_modules')).catch(() => undefined);
  await fs.rm(fixtureRoot, { recursive: true, force: true });
}
