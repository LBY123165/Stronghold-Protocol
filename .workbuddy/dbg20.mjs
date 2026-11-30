import { makeMatch } from '../test/match/harness.js';
const h = makeMatch({ humans: 20, difficulty: 'ABYSS', fake: true, seed: 84 });
h.start(); h.toPrep(1); h.m.round = 11; h.m.enterSpDraft(); h.m.flush(true);
console.log('sp groups:', h.m.sp.groups.length);
for (const group of h.m.sp.groups) {
  console.log(' group', group.id, 'players', group.playerIds.length, 'cards', group.cards.length, 'done', group.done);
  const pid = group.order[group.idx];
  const ps = h.m.players.get(pid);
  console.log('   turn player', pid, 'exists?', !!ps, 'left', ps?.left, 'isBot', ps?.isBot);
}
process.exit(0);
