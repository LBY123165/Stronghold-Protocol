import { makeMatch } from '../test/match/harness.js';
const h = makeMatch({ mode: 'solo', fake: true, botStrategy: 'external', externalReplay: true,
  seats: [{ seat: 0, playerId: 'ai_0', name: 'AI', isBot: true, connected: true }] });
h.start();
h.run(() => !!h.m.externalAI?.jobs?.size);
const job = [...h.m.externalAI.jobs.values()][0];
console.log('job.ps.botControlled =', job.ps.botControlled, 'alive =', job.ps.alive, 'valid =', job.valid());
console.log('active =', h.m.externalAI.active(job));
console.log('m.sched.now() =', h.m.sched.now(), 'deadline =', job.deadline);
process.exit(0);
