import { makeMatch, give, legalTileFor } from '../test/match/harness.js';
import { SharedPool } from '../server/match/pool.js';
import { refreshIoletaPlan, ioletaTarget } from '../server/match/botIoletaPolicy.js';

const h = makeMatch({ mode: 'solo', difficulty: 'HARD', seed: 11, fake: true }).start().toPrep();
const m = h.m, ps = m.order[0];
m.pool = new SharedPool(m.gd);
m.disabledBonds = [];
ps.bandId = 'band_ioleta';
ps.shop.slots.fill(null);
ps.shop.freeRefreshes = 0;
ps.funds = 20;
const plan = refreshIoletaPlan(m, ps);
console.log('framework:', plan.framework, 'fallback:', plan.fallback, 'goals:', plan.goals);
console.log('targets:', plan.targets.map(t => ({ base: t.base, copies: t.copies, elite: t.elite, stage: t.stage, bond: t.bond })));
console.log('--- ioletaTarget 查询 ---');
for (const id of ['chess_char_1_drey01_a']) {
  console.log(id, '->', ioletaTarget(m, ps, id));
}
console.log('--- 关键量 ---');
console.log('m.pool === poolGroups[0].pool ?', m.pool === m.poolGroups[0].pool);
console.log('poolFor(ps) === m.pool ?', m.poolFor(ps) === m.pool);
console.log('ps.poolOf(base) === m.pool ?', ps.poolOf('chess_char_1_drey01_a') === m.pool);
console.log('playerPools size:', m.playerPools.size);
console.log('poolGroups:', m.poolGroups.map(g => ({ id: g.id, players: g.playerIds, entries: g.pool.entries.size })));
console.log('m.pool entries:', m.pool.entries.size);
m.dispose();
