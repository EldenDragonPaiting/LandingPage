import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import type { StudioContent } from './src/types/studio';
import { validateStudioContent } from './src/lib/catalog';
import { localAdminPlugin } from './vite.local-admin';
import { materialSharingPlugin } from './vite.material-sharing';

const cacheKey = createHash('sha256').update(fileURLToPath(new URL('.', import.meta.url))).digest('hex').slice(0, 12);

export default defineConfig(({ command }) => ({
  cacheDir: path.join(tmpdir(), 'elden-dragon-studio-vite', cacheKey),
  server: {
    host: '127.0.0.1',
    watch: {
      // Visual Studio locks its index files while the solution is open.
      ignored: ['**/.vs/**'],
    },
  },
  plugins: [react(), materialSharingPlugin(), ...(command === 'serve' ? [localAdminPlugin()] : []), {
    name: 'validate-studio-content',
    buildStart() {
      const studioData = JSON.parse(readFileSync(new URL('./src/data/studio.json', import.meta.url), 'utf8')) as StudioContent;
      const errors = validateStudioContent(studioData);
      if (errors.length) this.error(errors.join('\n'));
    },
  }],
}));
