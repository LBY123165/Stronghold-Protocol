import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequestHandler } from '../server/http/routes.js';
import { createStaticHandler } from '../server/http/static.js';
const ORIGINAL_HTML = `<!doctype html><head><link rel="stylesheet" href="/css/test.css">
<script type="importmap">{"imports":{"lib":"/vendor/lib.js"}}</script>
<link rel="modulepreload" href="/js/main.js"></head>
<body><script type="module" src="/js/main.js"></script></body>`;
const FILES = {
  'public/index.html': ORIGINAL_HTML,
  'public/js/main.js': `import './child.js'; import '../../shared/core.js';\n${'// main\n'.repeat(180)}`,
  'public/js/child.js': 'export const child = true;',
  'public/css/test.css': '.app { color: green; }\n'.repeat(80),
  'public/vendor/lib.js': 'export const lib = true;\n'.repeat(80),
  'shared/core.js': 'export const core = true;',
  'sim/spec.js': 'export const sim = true;',
  'data/config.json': JSON.stringify({ config: Array.from({ length: 50 }, (_, n) => ({ id: n, text: '测试配置数据' })) }),
  'public/asset-cache-sw.js': '// service worker',
  'public/assets/art.svg': '<svg>asset</svg>',
};
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sp-http-dbg2-'));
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
    const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve({ status: res.statusCode, cc: res.headers['cache-control'], etag: res.headers.etag }));
  }); r.end();
});
console.log('/ →', await req('/'));
console.log('/assets/art.svg →', await req('/assets/art.svg'));
console.log('/assets/art.svg →', await req('/assets/art.svg'));
console.log('/asset-cache-sw.js →', await req('/asset-cache-sw.js'));
console.log('/js/asset-cache-worker.js →', await req('/js/asset-cache-worker.js'));
await fs.rm(root, { recursive: true, force: true });
server.close();
