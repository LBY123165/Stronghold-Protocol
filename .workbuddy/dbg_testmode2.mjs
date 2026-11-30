import { Lobby } from '../server/lobby.js';
import { SessionRegistry } from '../server/net.js';
const registry = new SessionRegistry();
const lobby = new Lobby({
  registry, content: { cs: 'ab'.repeat(32) },
  log: { info(){}, warn(){}, error(){}, debug(){} },
  options: { testMode: '1', testHost: '127.0.0.1' },
});
const player = (name) => { const s = registry.create(name); s.connected = true; s.messages = []; s.ws = { readyState:1, bufferedAmount:0, send:(t)=>s.messages.push(JSON.parse(t)) }; return s; };
const host = player('host'), guest = player('guest'), watcher = player('watcher');
lobby.create(host, { mode: 'coop', difficulty: 'NORMAL', test: true });
const code = host.roomCode;
lobby.join(guest, { code, testAck: true });
console.log('guest msgs:', JSON.stringify(guest.messages.map(m=>({t:m.t,test:m.test}))));
console.log('spectate no ack:', lobby.spectate(watcher, { code }));
console.log('spectate ack:', lobby.spectate(watcher, { code, testAck: true }));
console.log('watcher msgs:', JSON.stringify(watcher.messages.map(m=>({t:m.t,test:m.test}))));
lobby.shutdown();
