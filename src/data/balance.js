// 平衡參數檔（BALANCE_CONFIG）、核心戰鬥公式、FF5 雙軌 EXP+JP 模型與 7 大狀態異常定義

export const BALANCE_CONFIG = {
  maxLevel: 50,
  maxPartySize: 3,
  maxTavernRoster: 10,
  maxItemStack: 99,
  maxInheritedSkills: 2,
  startingGold: 180,
  wipeoutGoldRetention: 0.5, // DQ 式團滅保留一半金幣

  // 主角專屬特性
  protagonist: {
    expMultiplier: 2.0,
    jpMultiplier: 1.5,
    reincarnationBonus: 0.2, // 轉生永久 +20% 全能力加成
  },

  // 每步 1d100 隨機事件機率與防連抽冷卻
  dungeonEvents: {
    encounterChance: 12.0, // 任何步數可骰（允許練功）
    chestChance: 4.0,      // 僅未探索新格
    trapChance: 2.0,       // 低機率，僅未探索新格
    merchantChance: 1.5,   // 僅未探索新格，每層最多 1 次
    safeChance: 80.5,
    cooldowns: {
      encounterSteps: 3,
      chestSteps: 6,
      trapSteps: 10,
      merchantPerFloorMax: 1,
    },
    chestPerFloorMaxByStage: {
      1: 2,
      2: 2,
      3: 3,
      4: 3,
      5: 4,
      6: 4,
    },
    chestDropWeights: {
      gold: 0.45,
      consumable: 0.35,
      equipment: 0.20,
    },
  },

  // FF5 風格職業熟練度 JP 門檻（不隨角色等級膨脹）
  jpMasterThreshold: {
    1: 100, // 下級（2 技）
    2: 250, // 中級（4 技）
    3: 450, // 上級／複合隱藏上級（6 技）
    4: 600, // 隱藏究極「魔界之主」（8 技）
  },

  // 5 屬性相剋倍率
  elementMultipliers: {
    weak: 1.35,
    resist: 0.70,
    neutral: 1.0,
  },

  // 五屬性互剋表：火⇄冰、雷剋重甲、光⇄暗
  elementWeaknessMap: {
    fire: 'ice',
    ice: 'fire',
    light: 'dark',
    dark: 'light',
    thunder: 'armored',
  },
};

// 6 大基礎屬性定義（除 HP/MP 之外）
export const BASE_STATS_META = [
  { key: 'str', label: '力量', short: '力', desc: '決定物理攻擊力 (ATK = STR + 武器物攻)' },
  { key: 'vit', label: '體質', short: '防', desc: '決定物理防禦力、HP 成長與陷阱減傷' },
  { key: 'int', label: '魔力', short: '魔', desc: '決定魔法攻擊力與 MP 成長' },
  { key: 'mnd', label: '精神', short: '精', desc: '決定魔法防禦、治療量與異常抵抗' },
  { key: 'agi', label: '敏捷', short: '速', desc: '決定出手順序、物理閃避與逃跑率' },
  { key: 'luk', label: '幸運', short: '運', desc: '決定暴擊率、陷阱閃避與異常／偷竊率' },
];

// 7 大經典 FF／DQ 狀態異常（4 戰後殘留 ＋ 3 戰內暫時）
export const STATUS_AILMENTS = {
  poison: {
    id: 'poison',
    name: '中毒',
    icon: '毒',
    color: '#c86bff',
    persistsAfterBattle: true,
    desc: '戰中每回合扣 8% HP；迷宮每步扣微量 HP 並微閃紫光',
  },
  paralyze: {
    id: 'paralyze',
    name: '麻痺',
    icon: '麻',
    color: '#f5d24a',
    persistsAfterBattle: true,
    desc: '戰中 45% 機率無法行動；戰後持續殘留',
  },
  blind: {
    id: 'blind',
    name: '目盲',
    icon: '盲',
    color: '#d4dae8',
    persistsAfterBattle: true,
    desc: '物理命中率下降 35%；戰後持續殘留',
  },
  silence: {
    id: 'silence',
    name: '封魔沉默',
    icon: '封',
    color: '#5eb8ff',
    persistsAfterBattle: true,
    desc: '無法施放魔法與法術技能；戰後持續殘留',
  },
  confuse: {
    id: 'confuse',
    name: '混亂',
    icon: '亂',
    color: '#ff7eb6',
    persistsAfterBattle: false,
    desc: '2～3 回合內亂攻擊或發呆（戰後自動解除）',
  },
  sleep: {
    id: 'sleep',
    name: '睡眠',
    icon: '眠',
    color: '#8ec5ff',
    persistsAfterBattle: false,
    desc: '無法行動，受物攻立即驚醒（戰後自動解除）',
  },
  stun: {
    id: 'stun',
    name: '暈眩',
    icon: '暈',
    color: '#ffb24c',
    persistsAfterBattle: false,
    desc: '當回合跳過行動（戰後自動解除）',
  },
};

// FF5/FF6 平滑多項式 EXP 曲線（Lv.1 → Lv.50）
export function getNextLevelExp(level) {
  if (level >= BALANCE_CONFIG.maxLevel) return Infinity;
  return Math.round(12 * Math.pow(level, 2.2) + 25);
}

// 改良式 DQ 物理傷害公式
export function calcPhysicalDamage({ atk, def, skillMult = 1.0, isCrit = false, isDefending = false, rng = Math.random }) {
  const effectiveDef = isCrit ? def * 0.5 : def;
  let dmg = (atk * 1.4 - effectiveDef * 0.7) * skillMult * (0.9 + rng() * 0.2);
  if (isCrit) dmg *= 1.5;
  if (isDefending) dmg *= 0.5;
  return Math.max(1, Math.round(dmg));
}

// SFC 魔法傷害公式
export function calcMagicDamage({ skillPower, matk, mdef, elemMult = 1.0, isDefending = false, rng = Math.random }) {
  let dmg = (skillPower + matk * 1.2 - mdef * 0.6) * elemMult * (0.92 + rng() * 0.16);
  if (isDefending) dmg *= 0.5;
  return Math.max(1, Math.round(dmg));
}

// 治療量公式
export function calcHealAmount({ skillPower, mnd, relicHealBonus = 0, rng = Math.random }) {
  return Math.max(1, Math.round((skillPower + mnd * 1.0 + relicHealBonus) * (0.95 + rng() * 0.1)));
}

// 暴擊率與命中率安全上下限
export function calcCritChance(luk, gearCritBonus = 0) {
  return Math.min(0.45, Math.max(0.05, 0.05 + luk * 0.0015 + gearCritBonus));
}

export function calcHitChance(attackerAgi, defenderAgi, isBlind = false) {
  let base = 0.92 + (attackerAgi - defenderAgi) * 0.004;
  if (isBlind) base -= 0.35;
  return Math.min(0.98, Math.max(0.55, base));
}
