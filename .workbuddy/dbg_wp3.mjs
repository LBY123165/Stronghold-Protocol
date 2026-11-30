import { startServer } from '../server/index.js';
import { TestClient } from '../test/helpers/wsClient.js';
import { bandwidthProxy } from '../test/helpers/bandwidthProxy.js';
const server = await startServer({ port: 0, host: '127.0.0.1', quiet: true, seedFn: () => 123 });
const proxy = await bandwidthProxy(server.port);
const clients = [];
async function connect(name, wire = true) {
  const c = await TestClient.connect(`ws://127.0.0.1:${proxy.port}/ws`, { timeout: 8000, wire, wsOptions: { perMessageDeflate: { concurrencyLimit: 4 } } });
  clients.push(c);
  const h = await c.hello(name);
  c.id = h.playerId; c.token = h.token;
  return c;
}
for (let n = 0; n < 4; n++) {
  const players = [];
  for (let i = 0; i < 20; i++) players.push(await connect(`R${n+1}P${i+1}`));
  const host = players[0];
  console.log(`room ${n}: create`, (await host.request({ t: 'room.create', mode: 'coop', difficulty: 'HARD', capacity: 20 })).t);
  const state = await host.waitFor('room.state');
  for (const p of players.slice(1)) {
    const j = await p.request({ t: 'room.join', code: state.code });
    if (j.t !== 'ok') console.log('  join fail', j);
    const rd = await p.request({ t: 'room.ready', ready: true });
    if (rd.t !== 'ok') console.log('  ready fail', rd);
  }
  const room = server.lobby.getRoom(state.code);
  console.log(`  room ${n}: seats=${room.seats.filter(Boolean).length} version=${room.version}`);
  const spectator = await connect(`R${n+1}Viewer`);
  const sp = await spectator.request({ t: 'room.spectate', code: state.code });
  console.log(`  room ${n}: spectate=${sp.t} ${sp.error || ''}`);
  const st = await host.request({ t: 'room.start' });
  console.log(`  room ${n}: start=${st.t} ${st.error || ''}`);
  try {
    await Promise.all([...players, spectator].map((c) => c.waitFor('m.public', (m) => m.phase === 'INFO_CHECK')));
    console.log(`  room ${n}: all reached INFO_CHECK`);
  } catch (e) {
    console.log(`  room ${n}: WAIT FAILED: ${e.message}`);
    console.log(`    host wire=${host.wireVersion} want=${host.wantWire}`);
  }
}
await new Promise(r => setTimeout(r, 3000));
for (const [n, room] of server.lobby.rooms.entries()) {
  console.log('room', room.code, 'match?', !!room.match, 'phase', room.match?.phase, 'ready', room.seats.filter(s=>s&&s.ready).length, '/', room.seats.filter(Boolean).length);
}
process.exit(0);
