import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.NAGA_PREVIEW_PORT ?? 4174);
const routesPath = new URL('routes.json', import.meta.url);
const routes = new Map(Object.entries(JSON.parse(await readFile(routesPath, 'utf8'))));
const types = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.png', 'image/png'], ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.avif', 'image/avif'], ['.gif', 'image/gif'], ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'], ['.woff2', 'font/woff2'], ['.ttf', 'font/ttf'], ['.otf', 'font/otf']
]);
const publicRootFiles = new Set(['app.js', 'route-view.js', 'route-controls.js']);

createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.includes('\\') || pathname.includes('\0')) {
      response.writeHead(404).end('Not found');
      return;
    }
    const direct = pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '');
    const key = direct || '/en';
    const route = routes.get(key);
    const isHome = key === '/en';
    const canonical = isHome ? '/en' : key + '/';
    if (route && pathname !== canonical && !(isHome && pathname === '/')) {
      response.writeHead(308, { Location: canonical + url.search }).end();
      return;
    }

    const resource = route ?? pathname.slice(1);
    const file = resolve(root, resource);
    const local = relative(root, file);
    const type = types.get(extname(file));
    const asset = /^(assets\/|styles\/)/.test(resource) || publicRootFiles.has(resource);
    if (!local || local === '..' || local.startsWith('..' + sep) || isAbsolute(local) || !type || (!route && !asset)) {
      response.writeHead(404).end('Not found');
      return;
    }

    const metadata = await stat(file);
    if (!metadata.isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }

    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': metadata.size,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache'
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log('NAGA preview http://127.0.0.1:' + port + '/en · ' + routes.size + ' pages');
});

