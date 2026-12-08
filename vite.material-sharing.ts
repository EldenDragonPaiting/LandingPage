import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import type { StudioContent } from './src/types/studio';
import { uniqueMaterials } from './src/lib/catalog';
import { materialSharePath, renderMaterialRedirect, renderUnavailableLink } from './src/lib/material-sharing';

export function materialSharingPlugin(): Plugin {
  let root = '';
  function readContent(): StudioContent {
    return JSON.parse(readFileSync(`${root}/src/data/studio.json`, 'utf8'));
  }
  return {
    name: 'material-sharing',
    configResolved(config) { root = config.root; },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
        if (pathname !== '/r' && !pathname.startsWith('/r/')) return next();
        const content = readContent();
        const item = uniqueMaterials(content.materials.items).find(material => {
          const route = materialSharePath(material.id);
          return pathname === route || pathname === route.slice(0, -1);
        });
        response.statusCode = item ? 200 : 404;
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.setHeader('Cache-Control', 'no-store');
        response.end(request.method === 'HEAD' ? undefined : item ? renderMaterialRedirect(item, content.brand.name) : renderUnavailableLink());
      });
    },
    generateBundle() {
      const content = readContent();
      for (const item of uniqueMaterials(content.materials.items)) {
        this.emitFile({ type: 'asset', fileName: `${materialSharePath(item.id).slice(1)}index.html`, source: renderMaterialRedirect(item, content.brand.name) });
      }
      // Scope the Pages fallback to shared links, preserving the rest of the site.
      this.emitFile({ type: 'asset', fileName: 'r/404.html', source: renderUnavailableLink() });
    },
  };
}
