import { startServer } from '../server/index.js';
const srv = await startServer({ port: 0, quiet: false, host: '127.0.0.1' });
const r = await fetch(`http://127.0.0.1:${srv.port}/healthz`);
console.log('status', r.status);
console.log((await r.text()).slice(0, 400));
await srv.close();
process.exit(0);
