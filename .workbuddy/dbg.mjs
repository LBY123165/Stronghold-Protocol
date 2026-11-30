import { makeMatch } from '../test/match/harness.js';
const h = makeMatch({ mode: 'solo', fake: true, botStrategy: 'external', externalReplay: true,
  seats: [{ seat: 0, playerId: 'ai_0', name: 'AI', isBot: true, connected: true }] });
h.start();
for (let i = 0; i < 40; i++) {
  h.run(() => false, { maxSteps: 200 });
  console.log('phase', h.m.phase, 'round', h.m.round, 'draftTurn', h.m.draftTurn(), 'groups', h.m.draft?.groups?.length, h.m.draft?.groups?.map(g=>({done:g.done, idx:g.idx, order:g.order})));
  break;
}
process.exit(0);
