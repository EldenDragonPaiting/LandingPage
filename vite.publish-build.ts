import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

async function removeTemporaryDirectory(directory: string) {
  const resolved = path.resolve(directory);
  if (path.dirname(resolved) !== path.resolve(tmpdir()) || !path.basename(resolved).startsWith('elden-publish-')) {
    throw new Error('Diretório temporário de publicação inválido.');
  }
  await fs.rm(resolved, { recursive: true, force: true });
}

async function buildFiles(directory: string, relative = ''): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await fs.readdir(path.join(directory, relative), { withFileTypes: true })) {
    const filename = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await buildFiles(directory, filename));
    else files.push(filename);
  }
  return files;
}

function publishedFileKey(filename: string) {
  return process.platform === 'win32' ? filename.toLowerCase() : filename;
}

async function obsoleteFiles(dist: string, folder: string, pattern: RegExp, current: Set<string>) {
  try {
    const directory = await fs.realpath(path.join(dist, folder));
    if (path.relative(path.join(await fs.realpath(dist), folder), directory)) {
      throw new Error('A pasta de publicação aponta para fora do local esperado.');
    }
    return (await buildFiles(directory))
      .filter(filename => pattern.test(filename))
      .map(filename => path.join(folder, filename))
      .filter(filename => !current.has(publishedFileKey(filename)));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return [];
  }
}

export async function promotePublishBuild(candidate: string, dist: string) {
  const files = await buildFiles(candidate);
  if (!files.includes('index.html')) throw new Error('A versão gerada não contém index.html.');
  // Keep the old entry point usable until every new asset has been copied.
  files.sort((left, right) => Number(left === 'index.html') - Number(right === 'index.html') || left.localeCompare(right));
  const current = new Set(files.map(publishedFileKey));
  const stale = [
    ...await obsoleteFiles(dist, 'r', /^[a-zA-Z0-9_-]+[\\/]index\.html$/, current),
    ...await obsoleteFiles(dist, path.join('images', 'products'), /^[a-z0-9][a-z0-9._-]*\.(?:jpe?g|png|webp)$/i, current),
  ];
  const backup = await fs.mkdtemp(path.join(tmpdir(), 'elden-publish-backup-'));
  const changed: { destination: string; previous?: string }[] = [];
  let retainBackup = false;
  try {
    for (const filename of files) {
      const destination = path.join(dist, filename);
      const previous = path.join(backup, filename);
      let existed = false;
      try {
        await fs.mkdir(path.dirname(previous), { recursive: true });
        await fs.copyFile(destination, previous);
        existed = true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
      await fs.mkdir(path.dirname(destination), { recursive: true });
      changed.push({ destination, previous: existed ? previous : undefined });
      await fs.copyFile(path.join(candidate, filename), destination);
    }
    for (const filename of stale) {
      const destination = path.join(dist, filename);
      const previous = path.join(backup, filename);
      await fs.mkdir(path.dirname(previous), { recursive: true });
      await fs.copyFile(destination, previous);
      changed.push({ destination, previous });
      await fs.unlink(destination);
    }
    // Retain old hashed assets so already-open pages can finish loading them.
  } catch (error) {
    const restorationErrors: string[] = [];
    for (const file of changed.reverse()) {
      try {
        if (file.previous) await fs.copyFile(file.previous, file.destination);
        else await fs.rm(file.destination, { force: true });
      } catch (restoreError) {
        restorationErrors.push(restoreError instanceof Error ? restoreError.message : String(restoreError));
      }
    }
    if (restorationErrors.length) {
      retainBackup = true;
      throw new Error(`Não foi possível concluir a publicação nem restaurar todos os arquivos. A cópia anterior está em ${backup}. ${restorationErrors.join(' ')}`);
    }
    throw error;
  } finally {
    if (!retainBackup) await removeTemporaryDirectory(backup).catch(() => undefined);
  }
}

export async function createPublishBuild(root: string) {
  const candidate = await fs.mkdtemp(path.join(tmpdir(), 'elden-publish-candidate-'));
  const tsc = path.resolve(root, 'node_modules/typescript/bin/tsc');
  const vite = path.resolve(root, 'node_modules/vite/bin/vite.js');
  try {
    await execFileAsync(process.execPath, [tsc, '--noEmit', '-p', 'tsconfig.app.json'], { cwd: root, windowsHide: true });
    await execFileAsync(process.execPath, [vite, 'build', '--outDir', candidate], { cwd: root, windowsHide: true });
    await promotePublishBuild(candidate, path.resolve(root, 'dist'));
  } finally {
    await removeTemporaryDirectory(candidate).catch(() => undefined);
  }
}
