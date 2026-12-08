import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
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
try {
  await copySource(path.join(projectRoot, 'src'), path.join(fixtureRoot, 'src'));
  for (const file of ['package.json', 'index.html', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.json', 'vite.config.ts', 'vite.local-admin.ts', 'vite.publish-build.ts']) {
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
  const refreshed = await requestJson(port, 'GET', '/__local_admin/studio');
  assert.equal(refreshed.body.studio.courses.some(item => item.id === id), true);
  console.log('PASS saving a course and banner builds dist even when Windows blocks renaming the output directory');

  const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' }, path.join(fixtureRoot, 'vite.config.ts'));
  const validator = loaded.config.plugins.find(plugin => plugin?.name === 'validate-studio-content');
  await fs.writeFile(studioPath, JSON.stringify({ ...savedStudio, courses: [{ ...course, date: '2028-02-31' }] }));
  assert.throws(() => validator.buildStart.call({ error(message) { throw new Error(message); } }), /Data inválida/);
  console.log('PASS content validation reads current data after the configuration has loaded');
} finally {
  await server?.close();
  if (!path.resolve(fixtureRoot).startsWith(tempParent + path.sep) || !path.basename(fixtureRoot).startsWith('elden-admin-save-')) {
    throw new Error('Refusing to clean a directory outside the test fixture.');
  }
  await fs.unlink(path.join(fixtureRoot, 'node_modules')).catch(() => undefined);
  await fs.rm(fixtureRoot, { recursive: true, force: true });
}
