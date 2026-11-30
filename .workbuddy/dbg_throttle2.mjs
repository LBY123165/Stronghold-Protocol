import { Match } from '../server/match/Match.js';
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
console.log('1) sent', sent, 'timers', timers.map(t=>t.at), 'now', now);
// 定时器在 125 触发
now = timers[0].at;
timers[0].fn();
console.log('2) sent', sent, 'timers', timers.map(t=>t.at), 'now', now, '_lastPubAt', match._lastPubAt);
// 再调一次：now - _lastPubAt = 141-141 = 0 < 125 → 节流
now = 141 + 100;
match._maybeSendPublic(false);
console.log('3) sent', sent, 'timers', timers.map(t=>t.at));
const last = timers[timers.length-1];
now = last.at;
last.fn();
console.log('4) sent', sent);
