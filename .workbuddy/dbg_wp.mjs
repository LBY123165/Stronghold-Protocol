import { startServer } from '../server/index.js';
const server = await startServer({ port: 0, host: '127.0.0.1', quiet: true, seedFn: () => 123 });
const lobby = server.lobby;
console.log('server started, port', server.port);
const sess = lobby?.registry?.all?.() ?? [];
console.log('sessions', sess.length);
server.shutdown?.();
process.exit(0);
