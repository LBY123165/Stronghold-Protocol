import { readFileSync } from 'node:fs';
import { invasionEffectParameters } from '../sim/battle/invasionBondValues.js';
import { tierFor } from './bondsMeta.js';

// 怪物羁绊与出怪规则表（weishu-invasion data/monster_bond_effects.json）。原仓库由
// bridge/balance-invasion-bonds.js 从该文件建出平衡面板的字段表，这里只需运行时数值。
const rules = Object.freeze(JSON.parse(readFileSync(
  new URL('../../data/invasion/monster-bond-effects.json', import.meta.url), 'utf8')));

export const monsterCountBondIds = Object.freeze(Object.keys(rules.bonds));
export const monsterSpawnInterval = rules.spawnInterval;

/**
 * 平衡面板里对单个羁绊字段的覆盖值。面板（balance-lab）不在本仓库内，没有补丁来源时
 * 这两个函数只需保持「无补丁 = 不改动」的语义，字段边界由面板自己校验。
 */
function invasionBondSetting(id, key, patch) {
  const n = patch?.[key];
  return Number.isFinite(n) ? n : undefined;
}

/** 该羁绊这一档实际生效的参数；没有补丁就不下发，保持线上记录稀疏。 */
function invasionEffectSnapshot(id, tier, patch) {
  if (!tier || !patch) return null;
  let values = null;
  for (const [key, { levels }] of Object.entries(invasionEffectParameters[id] ?? {})) {
    const field = levels.length > 1 ? key + tier : key;
    const n = invasionBondSetting(id, field, patch);
    if (n != null) (values ??= {})[key] = n;
  }
  return values;
}

export function specialMonsterStatMultiplier(tier) {
  return rules.special.statMultipliers[tier - 1] ?? 1;
}

export function sizeMonsterLineup(lineup, gd = null, overrides = gd?.invasionBondOverrides) {
  const byPlayer = new Map();
  const records = lineup.map((unit) => {
    const record = gd?.chess(unit.chessId);
    const star = record?.isGolden || /_b$/.test(unit.chessId) ? 2 : 1;
    const normalCount = rules.baseCountByTier[record?.tier]?.[star] ?? rules.baseCountByStar[star];
    const pompeiiExtra = unit.strategy === 'pompeii' && record?.bonds?.includes('mon_main_slug') ? 1 : 0;
    const baseCount = normalCount + pompeiiExtra;
    const species = record?.baseId ?? String(unit.chessId).replace(/_b$/, '');
    const bonds = (record?.bonds ?? []).filter(id => id.startsWith('mon_'));
    const player = unit.sourcePlayerId ?? null;
    if (!byPlayer.has(player)) byPlayer.set(player, new Map());
    const members = byPlayer.get(player);
    for (const id of bonds) {
      if (!members.has(id)) members.set(id, new Set());
      members.get(id).add(species);
    }
    return { unit, star, baseCount, bonds, members, species, monsterTier: record?.tier };
  });
  return records.map(({ unit, star, baseCount, bonds, members, species, monsterTier }) => {
    let count = baseCount + (unit.extraMembers || 0);
    const tiers = {};
    const values = {};
    for (const id of bonds) {
      if (gd?.battleInactiveBonds?.has(id)) continue;
      const distinct = members.get(id).size;
      const bond = gd?.bond?.(id, overrides);
      const tier = bond ? tierFor(bond, distinct) : 0;
      if (!tier) continue;
      tiers[id] = tier;
      const patch = overrides?.[id];
      const effect = invasionEffectSnapshot(id, tier, patch);
      if (effect) values[id] = effect;
      const countBonus = rules.bonds[id]?.[tier - 1];
      if (countBonus) count += invasionBondSetting(id, 'extraPerUnit' + tier, patch) ?? countBonus.extraPerUnit;
    }
    const invasionBonds = { tiers, members: bonds, species, seat: unit.sourcePlayerId ?? null,
      gate: unit.gateIndex === 1 ? 'lower' : 'upper' };
    if (Object.keys(values).length) invasionBonds.values = values;
    const special = tiers.mon_minor_special;
    if (special) {
      const patch = overrides?.mon_minor_special;
      const coins = invasionBondSetting('mon_minor_special', 'coins' + monsterTier, patch) ?? rules.special.coinsByTier[monsterTier];
      if (coins > 0) invasionBonds.specialCoins = coins;
      const multiplier = invasionBondSetting('mon_minor_special', 'statMultiplier' + special, patch);
      if (Number.isFinite(multiplier)) invasionBonds.specialStatMultiplier = multiplier;
    }
    return { ...unit, star, count, invasionBonds };
  });
}
