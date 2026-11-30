import { makeMatch } from '../test/match/harness.js';
const h = makeMatch({ mode: 'solo', difficulty: 'HARD', seed: 11, fake: true }).start().toPrep();
const m = h.m;
const g = m.poolGroups[0];
console.log('group pool entries:', g.pool.entries.size, ' scale:', g.pool.scale);
console.log('m.pool entries:', m.pool.entries.size);
const gIds = new Set(g.pool.entries.keys());
const mIds = new Set(m.pool.entries.keys());
const onlyM = [...mIds].filter(id => !gIds.has(id));
console.log('只在全局池里的 (' + onlyM.length + '):', onlyM.slice(0, 25));
console.log('--- cap 对比 ---');
for (const id of onlyM.slice(0, 5)) {
  console.log(id, 'tier', m.gd.tierOf(id), 'global cap', m.pool.cap(id), 'group cap', g.pool.cap(id), 'poolCopies', m.gd.poolCopies(id));
}
console.log('--- 一个共有条目的 cap 对比 ---');
const shared = [...mIds].filter(id => gIds.has(id)).slice(0, 5);
for (const id of shared) console.log(id, 'global', m.pool.cap(id), 'group', g.pool.cap(id), 'tier', m.gd.tierOf(id));
m.dispose();
