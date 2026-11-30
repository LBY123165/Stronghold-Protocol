import { Match } from '../server/match/Match.js';
import { DELAYS } from '../server/match/match/common.js';
console.log('PUBLIC_THROTTLE =', DELAYS.PUBLIC_THROTTLE);
let now = 100, revision = 0;
const sent = [], timers = [];
const match = {
  _lastPubAt: 0,
  sched: { now: () => now, setTimeout: (fn, delay) => { timers.push({ fn, at: now + delay }); return timers.length; } },
  publicView: () => { if (revision === 0) now += 16; return { t: 'm.public', serverNow: now, revision: ++revision }; },
  broadcast: (view) => sent.push(view.serverNow),
  _maybeSendPublic: Match.prototype._maybeSendPublic,
};
match._maybeSendPublic(false);
console.log('after first: sent=', sent, 'now=', now, '_lastPubAt=', match._lastPubAt);
now = 200;
match._maybeSendPublic(false);
console.log('after second: sent=', sent, 'timers=', timers.map(t=>t.at));
