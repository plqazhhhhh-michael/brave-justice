// 隊伍與養成核心邏輯：數值計算、酒館隨機魔族招募、裝備相容判定、教會轉職／轉生／魔界之主／繼承技能池

import { BALANCE_CONFIG } from '../data/balance.js';
import { PROTAGONIST_JOBS, ALLY_JOBS, PLAYER_JOB_MAP } from '../data/allies.js';
import { WEAPONS, ARMORS, ACCESSORIES, ITEM_BY_ID } from '../data/equipment.js';

const DEMON_NAME_PREFIXES = [
  '巴爾', '莉莉', '阿撒', '墨菲', '薩麥', '貝爾', '卡爾', '緋夜',
  '暗影', '冥火', '紅蓮', '黑曜', '蒼狼', '鬼哭', '血月', '幽蘭',
];
const DEMON_NAME_SUFFIXES = [
  '斯', '亞', '克', '拉', '頓', '娜', '爾', '德', '羅', '菲', '格', '瑪',
];

export function getTavernUnlockedTier(unlockedStage) {
  if (unlockedStage >= 5) return 3;
  if (unlockedStage >= 3) return 2;
  return 1;
}

export function getRecruitPriceByTier(tier) {
  if (tier === 3) return 900;
  if (tier === 2) return 320;
  return 80;
}

function getTierBaseStats(tier, category) {
  const scale = tier === 3 ? 2.15 : tier === 2 ? 1.5 : 1.0;
  const base = {
    maxHp: Math.round(42 * scale),
    maxMp: Math.round(16 * scale),
    str: Math.round(9 * scale),
    vit: Math.round(9 * scale),
    int: Math.round(9 * scale),
    mnd: Math.round(9 * scale),
    agi: Math.round(9 * scale),
    luk: Math.round(8 * scale),
  };
  if (category === 'physical') {
    base.maxHp += Math.round(10 * scale);
    base.str += Math.round(4 * scale);
    base.vit += Math.round(3 * scale);
  } else if (category === 'magic') {
    base.maxMp += Math.round(10 * scale);
    base.int += Math.round(4 * scale);
    base.mnd += Math.round(2 * scale);
  } else {
    base.maxMp += Math.round(7 * scale);
    base.mnd += Math.round(4 * scale);
    base.agi += Math.round(2 * scale);
  }
  return base;
}

export function generateTavernCandidates(unlockedStage, count = 4) {
  const maxTier = getTavernUnlockedTier(unlockedStage);
  // 酒館僅招募一般職（不含 3 個複合型隱藏上級，隱藏上級必須透過教會轉職解鎖）
  const pool = ALLY_JOBS.filter((j) => !j.hidden && j.tier <= maxTier);
  // 優先提高當前最高階職業出現率，讓玩家推進關卡有感
  const weighted = [];
  for (const job of pool) {
    const w = job.tier === maxTier ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(job);
  }

  const out = [];
  for (let i = 0; i < count; i++) {
    const job = weighted[Math.floor(Math.random() * weighted.length)];
    const pre = DEMON_NAME_PREFIXES[Math.floor(Math.random() * DEMON_NAME_PREFIXES.length)];
    const suf = DEMON_NAME_SUFFIXES[Math.floor(Math.random() * DEMON_NAME_SUFFIXES.length)];
    const stats = getTierBaseStats(job.tier, job.category);
    const jitter = () => Math.floor(Math.random() * 3) - 1;
    stats.str = Math.max(4, stats.str + jitter());
    stats.vit = Math.max(4, stats.vit + jitter());
    stats.int = Math.max(4, stats.int + jitter());
    stats.mnd = Math.max(4, stats.mnd + jitter());
    stats.agi = Math.max(4, stats.agi + jitter());
    stats.luk = Math.max(4, stats.luk + jitter());

    const startLv = job.tier === 3 ? 16 : job.tier === 2 ? 8 : 1;
    out.push({
      uid: `ally_${Date.now()}_${i}_${Math.floor(Math.random() * 9999)}`,
      name: `${pre}${suf}`,
      isProtagonist: false,
      level: startLv,
      exp: 0,
      jobId: job.id,
      jobJp: { [job.id]: 0 },
      masteredJobs: [],
      inheritedSkills: [null, null],
      reincarnated: false,
      reincarnatedPath: null,
      masterStatBonuses: { hp: 0, mp: 0, str: 0, vit: 0, int: 0, mnd: 0, agi: 0, luk: 0 },
      baseStats: stats,
      hp: stats.maxHp,
      mp: stats.maxMp,
      ailments: [],
      equipment: { weapon: null, armor: null, accessory: null },
      recruitCost: getRecruitPriceByTier(job.tier),
    });
  }
  return out;
}

export function canEquipItem(member, item) {
  if (!member || !item) return false;
  const job = PLAYER_JOB_MAP[member.jobId];
  if (!job) return false;
  if (item.exclusiveJob && item.exclusiveJob !== member.jobId) return false;

  if (WEAPONS.some((w) => w.id === item.id)) {
    return job.weapons.includes(item.kind);
  }
  if (ARMORS.some((a) => a.id === item.id)) {
    return job.armors.includes(item.kind);
  }
  // 裝飾品全職業通用、零副作用
  if (ACCESSORIES.some((c) => c.id === item.id)) {
    return true;
  }
  return false;
}

export function getEquipmentSlotType(itemId) {
  if (WEAPONS.some((w) => w.id === itemId)) return 'weapon';
  if (ARMORS.some((a) => a.id === itemId)) return 'armor';
  if (ACCESSORIES.some((c) => c.id === itemId)) return 'accessory';
  return null;
}

export function calcMemberStats(member, equipmentOverride = null) {
  const b = member.baseStats || { maxHp: 40, maxMp: 15, str: 10, vit: 10, int: 10, mnd: 10, agi: 10, luk: 8 };
  const mb = member.masterStatBonuses || {};
  const mult = member.reincarnated ? 1 + BALANCE_CONFIG.protagonist.reincarnationBonus : 1;

  const eq = equipmentOverride || member.equipment || {};
  const wpn = eq.weapon ? ITEM_BY_ID[eq.weapon] : null;
  const arm = eq.armor ? ITEM_BY_ID[eq.armor] : null;
  const acc = eq.accessory ? ITEM_BY_ID[eq.accessory] : null;

  const maxHp = Math.round((b.maxHp + (mb.hp || 0)) * mult) + (wpn?.hp || 0) + (arm?.hp || 0) + (acc?.hp || 0);
  const maxMp = Math.round((b.maxMp + (mb.mp || 0)) * mult) + (wpn?.mp || 0) + (arm?.mp || 0) + (acc?.mp || 0);
  const str = Math.round((b.str + (mb.str || 0)) * mult) + (acc?.str || 0);
  const vit = Math.round((b.vit + (mb.vit || 0)) * mult) + (acc?.vit || 0);
  const int = Math.round((b.int + (mb.int || 0)) * mult) + (acc?.int || 0);
  const mnd = Math.round((b.mnd + (mb.mnd || 0)) * mult) + (acc?.mnd || 0);
  const agi = Math.round((b.agi + (mb.agi || 0)) * mult) + (wpn?.agi || 0) + (arm?.agi || 0) + (acc?.agi || 0);
  const luk = Math.round((b.luk + (mb.luk || 0)) * mult) + (acc?.luk || 0);

  return {
    maxHp,
    maxMp,
    str,
    vit,
    int,
    mnd,
    agi,
    luk,
    atk: str + (wpn?.atk || 0) + (acc?.atk || 0),
    def: vit + (arm?.def || 0) + (acc?.def || 0),
    matk: int + (wpn?.matk || 0) + (acc?.matk || 0),
    mdef: mnd + (arm?.mdef || 0) + (acc?.mdef || 0),
    healPower: mnd + (wpn?.heal || 0),
  };
}

// 取得某角色於「暗黑聖堂」可轉職清單（含已解鎖與未達前置說明）
export function getJobChangeOptions(member) {
  const mastered = new Set(member.masteredJobs || []);
  const options = [];

  if (member.isProtagonist) {
    for (const job of PROTAGONIST_JOBS) {
      let unlocked = false;
      let reason = '';
      if (job.id === 'demon_heir') {
        unlocked = true;
      } else if (job.id === 'lord_of_demon_realm') {
        const bothDone = mastered.has('destroyer_fiend') && mastered.has('void_archfiend');
        unlocked = Boolean(member.reincarnated && bothDone);
        reason = unlocked ? '雙線圓滿覺醒！' : '需轉生並修滿物理＋魔法兩條上級線';
      } else {
        const prereqs = job.prereq || [];
        unlocked = prereqs.every((p) => mastered.has(p));
        if (!unlocked) {
          const needNames = prereqs.map((id) => PLAYER_JOB_MAP[id]?.name || id).join('＋');
          reason = `需先 MASTER：${needNames}`;
        }
      }
      options.push({
        job,
        unlocked,
        isCurrent: member.jobId === job.id,
        isMastered: mastered.has(job.id),
        reason,
      });
    }
    return options;
  }

  // 同伴 21 職：6 下級 + 6 中級 + 6 一般上級 + 3 複合隱藏上級
  const masteredT2Cats = new Set(
    ALLY_JOBS.filter((j) => j.tier === 2 && mastered.has(j.id)).map((j) => j.category)
  );

  for (const job of ALLY_JOBS) {
    let unlocked = false;
    let reason = '';
    if (job.tier === 1) {
      unlocked = true;
    } else if (job.hidden && job.prereqCategories) {
      unlocked = job.prereqCategories.every((cat) => masteredT2Cats.has(cat));
      if (!unlocked) {
        const catMap = { physical: '物理中級', magic: '魔法中級', support: '輔助中級' };
        reason = `需 MASTER：${job.prereqCategories.map((c) => catMap[c]).join('＋')}`;
      }
    } else {
      const prereqs = job.prereq || [];
      unlocked = prereqs.every((p) => mastered.has(p));
      if (!unlocked) {
        const needNames = prereqs.map((id) => PLAYER_JOB_MAP[id]?.name || id).join('＋');
        reason = `需先 MASTER：${needNames}`;
      }
    }
    options.push({
      job,
      unlocked,
      isCurrent: member.jobId === job.id,
      isMastered: mastered.has(job.id),
      reason,
    });
  }
  return options;
}

// 主角轉生資格檢查：已 MASTER 任一上級線（破壞魔神 or 虛空大賢魔）且尚未轉生
export function checkProtagonistReincarnation(member) {
  if (!member?.isProtagonist) return { eligible: false, path: null };
  if (member.reincarnated) return { eligible: false, already: true, path: member.reincarnatedPath };
  const mastered = new Set(member.masteredJobs || []);
  if (mastered.has('destroyer_fiend')) return { eligible: true, path: 'physical' };
  if (mastered.has('void_archfiend')) return { eligible: true, path: 'magic' };
  return { eligible: false, path: null };
}

export function performProtagonistReincarnation(member) {
  const check = checkProtagonistReincarnation(member);
  if (!check.eligible) return false;
  member.reincarnated = true;
  member.reincarnatedPath = check.path;
  member.level = 1;
  member.exp = 0;
  member.jobId = 'demon_heir';
  member.baseStats = { maxHp: 46, maxMp: 18, str: 11, vit: 9, int: 11, mnd: 8, agi: 10, luk: 9 };
  const st = calcMemberStats(member);
  member.hp = st.maxHp;
  member.mp = st.maxMp;
  return true;
}

// 切換職業後自動卸下新職業無法穿戴的裝備回到倉庫
export function applyJobChange(state, member, newJobId) {
  member.jobId = newJobId;
  if (!member.jobJp) member.jobJp = {};
  if (member.jobJp[newJobId] == null) member.jobJp[newJobId] = 0;

  const removed = [];
  for (const slot of ['weapon', 'armor']) {
    const eqId = member.equipment?.[slot];
    if (!eqId) continue;
    const item = ITEM_BY_ID[eqId];
    if (item && !canEquipItem(member, item)) {
      member.equipment[slot] = null;
      state.armory.push(eqId);
      removed.push(item.name);
    }
  }
  const st = calcMemberStats(member);
  member.hp = Math.min(member.hp, st.maxHp);
  member.mp = Math.min(member.mp, st.maxMp);
  return removed;
}

// 取得角色所有已 MASTER 職業的技能池（供「暗黑聖堂 → 選擇繼承技能」挑選最多 2 招）
export function getMasteredSkillPool(member) {
  const currentJob = PLAYER_JOB_MAP[member.jobId];
  const currentSkillIds = new Set((currentJob?.skills || []).map((s) => s.id));
  const pool = [];
  const seen = new Set();

  for (const jobId of member.masteredJobs || []) {
    const job = PLAYER_JOB_MAP[jobId];
    if (!job) continue;
    for (const sk of job.skills) {
      if (seen.has(sk.id)) continue;
      seen.add(sk.id);
      pool.push({
        ...sk,
        fromJobId: jobId,
        fromJobName: job.name,
        alreadyInCurrentJob: currentSkillIds.has(sk.id),
      });
    }
  }
  return pool;
}

export function getShopGearForStage(unlockedStage) {
  return {
    weapons: WEAPONS.filter((w) => !w.rare && w.stage <= unlockedStage),
    armors: ARMORS.filter((a) => !a.rare && a.stage <= unlockedStage),
    accessories: ACCESSORIES.filter((c) => !c.rare && c.stage <= unlockedStage),
  };
}
