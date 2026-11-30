import { makeMatch } from '../test/match/harness.js';
const h = makeMatch({ mode: 'coop', difficulty: 'NORMAL', seed: 11, humans: 20, fake: true }).start().toPrep();
const m = h.m;
console.log('poolGroups:', m.poolGroups.map(g => ({ id: g.id, size: g.playerIds.length, scale: g.scale })));
const g0 = m.poolGroups[0];
console.log('group0 itemPool cap(chess_item_1_01_e_a):', g0.itemPool.cap('chess_item_1_01_e_a'));
console.log('group0 itemPool held:', g0.itemPool.held('chess_item_1_01_e_a'));
console.log('group0 itemPool debt:', g0.itemPool.debtOf('chess_item_1_01_e_a'));
console.log('--- 每组的 held/cap ---');
for (const g of m.poolGroups) {
  console.log(`group ${g.id} (${g.playerIds.length}人, scale ${g.scale}): held=${g.itemPool.held('chess_item_1_01_e_a')} cap=${g.itemPool.cap('chess_item_1_01_e_a')}`);
}
console.log('--- gd 原值 ---');
console.log('itemPoolCopies:', m.gd.itemPoolCopies('chess_item_1_01_e_a'));
console.log('economy.itemPoolCopies:', JSON.stringify(m.gd.economy.itemPoolCopies));
m.dispose();
