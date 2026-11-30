import { Lobby } from '../server/lobby.js';
import { SessionRegistry } from '../server/net.js';
const registry = new SessionRegistry();
const lobby = new Lobby({
  registry, content: { cs: 'ab'.repeat(32) },
  log: { info(){}, warn(){}, error(){}, debug(){} },
  testMode: '1', testHost: '127.0.0.1',
  options: { testMode: '1', testHost: '127.0.0.1' },
});
const player = (name) => { const s = registry.create(name); s.connected = true; s.messages = []; s.ws = { readyState:1, bufferedAmount:0, send:(t)=>s.messages.push(JSON.parse(t)) }; return s; };
const host = player('host'), guest = player('guest');
console.log('create:', lobby.create(host, { mode: 'coop', difficulty: 'NORMAL', test: true }));
const code = host.roomCode;
console.log('join no ack:', lobby.join(guest, { code }));
console.log('join ack:', lobby.join(guest, { code, testAck: true }));
console.log('guest messages:', JSON.stringify(guest.messages.map(m => ({ t: m.t, test: m.test })), null, 1));
lobby.shutdown();
