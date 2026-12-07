import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const root = new URL('./', import.meta.url);
const build = spawnSync(process.execPath, ['build.mjs', '--pages'], { cwd: root, stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status ?? 1);

const out = new URL('dist-pages/', root);
const files = {
  'index.html': 'text/html; charset=utf-8',
  'app.js': 'text/javascript; charset=utf-8',
  'editor.js': 'text/javascript; charset=utf-8',
  'browser-store.js': 'text/javascript; charset=utf-8',
  'model.js': 'text/javascript; charset=utf-8',
  'app.css': 'text/css; charset=utf-8',
  'cover.webp': 'image/webp',
  'favicon.svg': 'image/svg+xml'
};
const staticFiles = new Map(await Promise.all(Object.entries(files).map(async ([name, type]) =>
  ['/' + name, { type, body: await readFile(new URL(name, out)) }])));

const port = Number(process.env.COLUM_PORT ?? 4173);
const origin = 'http://127.0.0.1:' + port;
createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }
  const path = new URL(request.url, origin).pathname;
  const file = staticFiles.get(path === '/' ? '/index.html' : path);
  if (!file) {
    response.writeHead(404);
    response.end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': file.body.length,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-cache'
  });
  response.end(request.method === 'HEAD' ? undefined : file.body);
}).listen(port, '127.0.0.1', () => console.log('Abre Colum en ' + origin));

