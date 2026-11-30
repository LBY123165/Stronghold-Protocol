import { makeMatch } from '../test/match/harness.js';
import { encodeWire, decodeWire } from '../shared/wireCodec.js';
const clone = v => JSON.parse(JSON.stringify(v));
const roundTrip = (v, d = null) => decodeWire(clone(encodeWire(clone(v), d)), d);
const h = makeMatch({ humans: 20, difficulty: 'ABYSS', fake: true, seed: 84 });
h.start(); h.toPrep(1); h.m.round = 11; h.m.enterSpDraft(); h.m.flush(true);
const handle = h.m.handle.bind(h.m);
h.m.handle = (playerId, msg) => {
  const rt = roundTrip(clone(msg), 'c2s');
  console.log('handle', playerId, JSON.stringify(msg), '-> rt', JSON.stringify(rt));
  return handle(playerId, rt);
};
for (const group of h.m.sp.groups) {
  console.log('--- group', group.id, 'idx', group.idx);
  let n = 0;
  while (!group.done && n < 8) {
    const playerId = group.order[group.idx];
    const card = group.cards.find((c) => group.taken[c.idx] == null);
    if (!card) break;
    const r = h.m.handle(playerId, { t: 'g.choice', idx: card.idx, draftId: h.m.sp.id, groupId: group.id });
    console.log('  ->', JSON.stringify(r));
    if (r?.error) break;
    h.m.flush(true); n++;
  }
  if (group.done) break;
}
process.exit(0);
