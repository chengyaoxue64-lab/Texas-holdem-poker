import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const serveDist = process.argv.includes('--dist');
const baseDir = serveDist ? resolve(root, 'dist') : root;
const preferredPort = Number(process.env.PORT) || 5173;

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);
  const filePath = safePath(pathname === '/' ? '/index.html' : pathname);

  if (!filePath) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    const details = await stat(filePath);
    const finalPath = details.isDirectory() ? join(filePath, 'index.html') : filePath;
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(finalPath)] ?? 'application/octet-stream'
    });
    createReadStream(finalPath).pipe(response);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});

listen(preferredPort);

function listen(port) {
  server.once('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      listen(port + 1);
      return;
    }
    throw error;
  });

  server.listen(port, () => {
    const mode = serveDist ? 'preview' : 'dev';
    console.log(`Texas Hold'em ${mode} server: http://localhost:${port}`);
  });
}

function safePath(pathname) {
  const resolved = normalize(resolve(baseDir, `.${pathname}`));
  if (!resolved.startsWith(baseDir) || !existsSync(resolved)) {
    return null;
  }
  return resolved;
}
