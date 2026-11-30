import { makeMatch } from '../test/match/harness.js';
const h = makeMatch({ mode: 'solo', fake: true, botStrategy: 'external', externalReplay: true,
  seats: [{ seat: 0, playerId: 'ai_0', name: 'AI', isBot: true, connected: true }] });
h.start();
h.run(() => !!h.m.externalAI?.jobs?.size);
console.log('pending jobs:', h.m.externalAI?.jobs?.size);
const job = [...h.m.externalAI.jobs.values()][0];
console.log('job kind:', job?.kind, 'id:', job?.id);
h.m.externalReply(job.id, { v: 'sp-ai/1', id: job.id, intents: [{ t: 'g.band', bandId: 'band_bldsk' }], done: true }, false);
for (let i=0;i<10;i++) {
  h.run(() => false, { maxSteps: 100 });
  console.log(i, 'phase', h.m.phase, 'round', h.m.round, 'picks', JSON.stringify(h.m.draft?.groups?.[0]?.picks), 'idx', h.m.draft?.groups?.[0]?.idx);
}
process.exit(0);
