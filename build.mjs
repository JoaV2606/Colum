import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('./', import.meta.url);
const pagesBuild = process.argv.includes('--pages');
const files = {
  '/model.js': 'text/javascript; charset=utf-8',
  '/editor.js': 'text/javascript; charset=utf-8',
  '/browser-store.js': 'text/javascript; charset=utf-8',
  '/app.js': 'text/javascript; charset=utf-8',
  '/app.css': 'text/css; charset=utf-8',
  '/cover.webp': 'image/webp',
  '/favicon.svg': 'image/svg+xml',
  '/index.html': 'text/html; charset=utf-8',
};

const assets = {};
const versions = {};
const load = name => readFile(new URL('public/' + name, root));
for (const [path, mime] of Object.entries(files)) {
  const name = path.slice(1);
  const file = await load(name);
  const binary = mime === 'image/webp';
  let content = file.toString(binary ? 'base64' : 'utf8');
  if (name === 'index.html' && pagesBuild) content = content.replace('<body>', '<body data-storage="browser">');
  if (!binary) {
    for (const [asset, version] of Object.entries(versions)) {
      content = content.replaceAll('./' + asset, './' + asset + '?v=' + version);
    }
  }
  assets[path] = [mime, content];
  versions[name] = createHash('sha256').update(content).digest('hex').slice(0, 12);
}

if (pagesBuild) {
  const out = new URL('dist-pages/', root);
  await mkdir(out, { recursive: true });
  await Promise.all(Object.entries(assets).map(([path, [mime, content]]) =>
    writeFile(new URL(path.slice(1), out), mime === 'image/webp' ? Buffer.from(content, 'base64') : content)));
  await writeFile(new URL('.nojekyll', out), '');
  console.log('Demo estática disponible en dist-pages/.');
} else {
  assets['/'] = assets['/index.html'];
  delete assets['/index.html'];
  const out = new URL('dist/server/', root);
  await mkdir(out, { recursive: true });
  const domain = await load('model.js');
  const server = await readFile(new URL('server.mjs', root), 'utf8');
  await writeFile(new URL('index.js', out), 'const assets = ' + JSON.stringify(assets) + ';\n' + domain + '\n' + server);
}

