import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = await fs.readFile(new URL('../vite.publish-build.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
const exports = {};
runInNewContext(compiled, { exports, require: createRequire(import.meta.url), process });
const { promotePublishBuild } = exports;

const parent = path.resolve(os.tmpdir());
const fixture = await fs.mkdtemp(path.join(parent, 'elden-publish-test-'));
const candidate = path.join(fixture, 'candidate');
const dist = path.join(fixture, 'dist');
try {
  for (const directory of [candidate, dist]) await fs.mkdir(path.join(directory, 'assets'), { recursive: true });
  await fs.writeFile(path.join(dist, 'index.html'), 'previous entry');
  await fs.writeFile(path.join(dist, 'assets/00-existing.js'), 'previous asset');
  await fs.writeFile(path.join(candidate, 'index.html'), 'new entry');
  await fs.writeFile(path.join(candidate, 'assets/00-existing.js'), 'new asset');
  await fs.writeFile(path.join(candidate, 'assets/01-added.js'), 'added asset');
  const blocked = path.join(candidate, 'assets/02-blocked.js');
  await fs.writeFile(blocked, 'last asset');
  await fs.mkdir(path.join(dist, 'r/removed-product'), { recursive: true });
  await fs.writeFile(path.join(dist, 'r/removed-product/index.html'), 'old seller redirect');
  await fs.mkdir(path.join(candidate, 'r/kept-product'), { recursive: true });
  await fs.writeFile(path.join(candidate, 'r/kept-product/index.html'), 'current seller redirect');
  const copyFile = fs.copyFile;
  try {
    fs.copyFile = async (from, to, ...options) => {
      if (path.resolve(from) === blocked) throw Object.assign(new Error('EPERM: locked file'), { code: 'EPERM' });
      return copyFile(from, to, ...options);
    };
    await assert.rejects(promotePublishBuild(candidate, dist), /locked file/);
  } finally {
    fs.copyFile = copyFile;
  }
  assert.equal(await fs.readFile(path.join(dist, 'index.html'), 'utf8'), 'previous entry');
  assert.equal(await fs.readFile(path.join(dist, 'assets/00-existing.js'), 'utf8'), 'previous asset');
  await assert.rejects(fs.stat(path.join(dist, 'assets/01-added.js')), { code: 'ENOENT' });
  assert.equal(await fs.readFile(path.join(dist, 'r/removed-product/index.html'), 'utf8'), 'old seller redirect');
  console.log('PASS a failed copy restores overwritten files and removes partial new assets');

  try {
    fs.copyFile = async (from, to, ...options) => {
      if (path.resolve(from) === path.join(candidate, 'index.html')) {
        assert.equal(await fs.readFile(path.join(dist, 'index.html'), 'utf8'), 'previous entry');
        assert.equal(await fs.readFile(path.join(dist, 'assets/02-blocked.js'), 'utf8'), 'last asset');
      }
      return copyFile(from, to, ...options);
    };
    await promotePublishBuild(candidate, dist);
  } finally {
    fs.copyFile = copyFile;
  }
  assert.equal(await fs.readFile(path.join(dist, 'index.html'), 'utf8'), 'new entry');
  assert.equal(await fs.readFile(path.join(dist, 'assets/00-existing.js'), 'utf8'), 'new asset');
  console.log('PASS the entry point is published only after all resources are available');
  await assert.rejects(fs.stat(path.join(dist, 'r/removed-product/index.html')), { code: 'ENOENT' });
  assert.equal(await fs.readFile(path.join(dist, 'r/kept-product/index.html'), 'utf8'), 'current seller redirect');
  console.log('PASS publishing removes stale product redirects without removing current shared pages');
} finally {
  if (path.dirname(path.resolve(fixture)) !== parent || !path.basename(fixture).startsWith('elden-publish-test-')) {
    throw new Error('Refusing to remove a directory outside the test fixture.');
  }
  await fs.rm(fixture, { recursive: true, force: true });
}
