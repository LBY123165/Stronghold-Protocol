import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequestHandler } from '../server/http/routes.js';
import { createStaticHandler } from '../server/http/static.js';

const FILES = {
  'public/index.html': '<!doctype html><html><head><script type="importmap">{"imports":{"/js/main.js":"/js/main.js?rv=abc"}}</script></head><body></body></html>',
  'public/js/main.js': 'export const x = 1;\n'.repeat(200),
  'public/css/test.css': 'body{}\n'.repeat(200),
  'data/config.json': '{"a":1}\n'.repeat(200),
  'shared/core.js': 'export const c = 1;\n',
  'sim/spec.js': 'export const s = 1;\n',
  'public/vendor/lib.js': 'export const l = 1;\n',
};
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sp-http-dbg-'));
for (const [file, body] of Object.entries(FILES)) {
  await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await fs.writeFile(path.join(root, file), body);
}
const dirs = { publicDir: path.join(root, 'public'), dataDir: path.join(root, 'data'), sharedDir: path.join(root, 'shared'),
  simDir: path.join(root, 'sim'), packsDir: path.join(root, 'packs'), log: { info(){}, warn(){}, error(){}, debug(){} } };
const server = http.createServer(createRequestHandler({ serveStatic: createStaticHandler(dirs) }));
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const req = (p, headers = {}) => new Promise((resolve) => {
  const r = http.request({ port, path: p, headers }, (res) => {
    const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, len: Buffer.concat(chunks).length }));
  }); r.end();
});
console.log('/ →', await req('/'));
console.log('/js/main.js (br) →', await req('/js/main.js', { 'Accept-Encoding': 'br' }));
console.log('/js/main.js?rv=abc →', await req('/js/main.js?rv=abc'));
await fs.rm(root, { recursive: true, force: true });
server.close();
