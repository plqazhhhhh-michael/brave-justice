// 4.2 戰鬥數值引擎：6 維屬性、5 屬性相剋、物理／魔法／治療／暴擊／逃跑公式、7 大異常狀態、28 職＋7 Boss AI、EXP/JP 雙軌與 ★MASTER 獎勵、DQ 式團滅

import {
  BALANCE_CONFIG,
  STATUS_AILMENTS,
  getNextLevelExp,
  calcPhysicalDamage,
  calcMagicDamage,
  calcHealAmount,
  calcCritChance,
  calcHitChance,
} from '../data/balance.js';
import { ENEMY_JOBS, FINAL_BOSSES } from '../data/enemies.js';
import { PLAYER_JOB_MAP } from '../data/allies.js';
import { ITEM_BY_ID } from '../data/equipment.js';
import { calcMemberStats } from './partyLogic.js';

// 取得某角色於戰鬥中可用的完整技能清單（當前職已解鎖技能 ＋ 最多 2 格自選繼承技）
export function getMemberBattleSkills(member) {
  const job = PLAYER_JOB_MAP[member.jobId];
  const skills = [];
  if (job) {
    const jp = (member.jobJp && member.jobJp[job.id]) || 0;
    const isMastered = (member.masteredJobs || []).includes(job.id);
    const maxThreshold = BALANCE_CONFIG.jpMasterThreshold[job.tier] || 100;
    const total = job.skills.length;
    job.skills.forEach((sk, idx) => {
      // 第 1 招（或前 2 招）0 JP 即會，其餘依 JP 比例線性解鎖；已 Master 則全開
      const reqJp = idx === 0 ? 0 : Math.floor((idx / total) * maxThreshold);
      if (isMastered || jp >= reqJp) {
        skills.push({ ...sk, inherited: false });
      }
    });
  }
  for (const skId of member.inheritedSkills || []) {
    if (!skId) continue;
    for (const j of Object.values(PLAYER_JOB_MAP)) {
      const found = j.skills.find((s) => s.id === skId);
      if (found && !skills.some((s) => s.id === found.id)) {
        skills.push({ ...found, inherited: true, fromJobName: j.name });
      }
    }
  }
  return skills;
}

// 計算成員在戰鬥中的即時攻防數值（含裝飾品百分比加成與戰內 Buff/Debuff）
export function getCombatStats(actor) {
  if (actor.side === 'player') {
    const base = calcMemberStats(actor.member);
    const acc = actor.member.equipment?.accessory ? ITEM_BY_ID[actor.member.equipment.accessory] : null;
    const allPct = 1 + (acc?.allStatPct || 0);
    const atkPct = 1 + (acc?.atkPct || 0) + (acc?.dualAtkPct || 0);
    const matkPct = 1 + (acc?.matkPct || 0) + (acc?.dualAtkPct || 0);
    const defPct = 1 + (acc?.dualDefPct || 0);
    const bf = actor.buffs;
    return {
      maxHp: Math.round(base.maxHp * allPct),
      maxMp: Math.round(base.maxMp * allPct),
      atk: Math.round(base.atk * allPct * atkPct * (bf.atkMod || 1)),
      def: Math.round(base.def * allPct * defPct * (bf.defMod || 1)),
      matk: Math.round(base.matk * allPct * matkPct * (bf.matkMod || 1)),
      mdef: Math.round(base.mdef * allPct * defPct * (bf.mdefMod || 1)),
      agi: Math.round(base.agi * allPct * (bf.agiMod || 1)),
      luk: Math.round(base.luk * allPct),
      mnd: Math.round(base.mnd * allPct),
      healPower: Math.round(base.healPower * allPct),
      critBonus: (acc?.crit || 0) + (bf.critBonus || 0),
      physDmgReduce: acc?.physDmgReduce || 0,
      mpCostReduce: acc?.mpCostReduce || 0,
      regenPct: acc?.regenPct || 0,
      immune: acc?.immune || [],
      immuneAll: Boolean(acc?.immuneAll),
    };
  }
  const s = actor.baseStats;
  const bf = actor.buffs;
  return {
    maxHp: actor.maxHp,
    maxMp: 999,
    atk: Math.round(s.atk * (bf.atkMod || 1)),
    def: Math.round(s.def * (bf.defMod || 1)),
    matk: Math.round(s.matk * (bf.matkMod || 1)),
    mdef: Math.round(s.mdef * (bf.mdefMod || 1)),
    agi: Math.round(s.agi * (bf.agiMod || 1)),
    luk: s.luk || 12,
    mnd: Math.round((s.mdef || 12) * 0.8),
    healPower: Math.round((s.matk || 12) * 0.5),
    critBonus: bf.critBonus || 0,
    physDmgReduce: 0,
    mpCostReduce: 0,
    regenPct: actor.passiveRegen || 0,
    immune: actor.isBoss ? ['confuse', 'sleep'] : [],
    immuneAll: false,
  };
}

// 建立第 1～5 關固定人類 Boss 戰鬥實體（含專屬特色技能組）與第 6 關雙最終 Boss
export function buildBossCombatant(stage, protagonistJobId) {
  if (stage.id === 6) {
    const isTrue = protagonistJobId === 'lord_of_demon_realm';
    const raw = isTrue ? FINAL_BOSSES.first_hero : FINAL_BOSSES.legendary_hero;
    return {
      uid: raw.id,
      id: raw.id,
      name: raw.name,
      title: raw.title,
      side: 'enemy',
      isBoss: true,
      isFinalBoss: true,
      isTrueBoss: isTrue,
      maxHp: raw.hp,
      hp: raw.hp,
      baseStats: { ...raw.stats },
      skills: raw.skills,
      weakTo: 'dark',
      passiveRegen: 0.03,
      phase2: false,
      charging: false,
      omniCooldown: 0,
      ailments: [],
      tempAilments: {},
      buffs: {},
      defending: false,
      ngPlusDefeatQuote: isTrue ? stage.trueBoss.ngPlusDefeatQuote : stage.boss.ngPlusDefeatQuote,
    };
  }

  const b = stage.boss;
  const presets = {
    1: {
      stats: { atk: 24, def: 18, matk: 12, mdef: 12, agi: 12, luk: 10 },
      weakTo: 'thunder',
      skills: [
        { id: 'b1_slash', name: '鐵壁重斬', type: 'phys', mult: 1.5, target: 'one' },
        { id: 'b1_sweep', name: '騎士橫掃', type: 'phys', mult: 1.15, target: 'all' },
        { id: 'b1_guard', name: '邊境鐵壁', type: 'buff', buff: 'defUp', target: 'self' },
        { id: 'b1_break', name: '破甲重擊', type: 'phys', mult: 1.35, debuff: 'defDown', target: 'one' },
      ],
    },
    2: {
      stats: { atk: 34, def: 24, matk: 36, mdef: 28, agi: 22, luk: 18 },
      weakTo: 'fire',
      skills: [
        { id: 'b2_rose', name: '薔薇炎刃', type: 'magicPhys', element: 'fire', mult: 1.5, target: 'one' },
        { id: 'b2_pollen', name: '迷醉花霧', type: 'ailment', ailment: 'sleep', chance: 0.45, target: 'all' },
        { id: 'b2_blizz', name: '冰晶圓舞', type: 'magic', element: 'ice', power: 46, target: 'all' },
        { id: 'b2_heal', name: '貴族秘藥', type: 'heal', power: 110, target: 'self' },
      ],
    },
    3: {
      stats: { atk: 48, def: 32, matk: 34, mdef: 34, agi: 36, luk: 28 },
      weakTo: 'fire',
      skills: [
        { id: 'b3_rain', name: '獵魔箭雨', type: 'phys', mult: 1.25, target: 'all' },
        { id: 'b3_snipe', name: '貫心狙擊', type: 'phys', mult: 1.85, critBonus: 0.25, target: 'one' },
        { id: 'b3_venom', name: '古森毒箭', type: 'phys', mult: 1.35, ailment: 'poison', chance: 0.65, target: 'one' },
        { id: 'b3_howl', name: '獵王威壓', type: 'debuff', debuff: 'defDown', target: 'all' },
      ],
    },
    4: {
      stats: { atk: 44, def: 42, matk: 64, mdef: 56, agi: 38, luk: 30 },
      weakTo: 'ice',
      skills: [
        { id: 'b4_sun', name: '烈日偽神諭', type: 'magic', element: 'fire', power: 92, target: 'all' },
        { id: 'b4_grav', name: '砂海重力陣', type: 'percent', ratio: 0.25, target: 'all' },
        { id: 'b4_seal', name: '聖典封魔印', type: 'magic', element: 'light', power: 76, ailment: 'silence', chance: 0.45, target: 'all' },
        { id: 'b4_dispel', name: '砂暴破魔波', type: 'dispel', target: 'all' },
      ],
    },
    5: {
      stats: { atk: 80, def: 62, matk: 56, mdef: 52, agi: 50, luk: 34 },
      weakTo: 'thunder',
      skills: [
        { id: 'b5_jump', name: '天峰飛龍墜', type: 'phys', mult: 2.1, ignoreDef: 0.4, target: 'one' },
        { id: 'b5_breath', name: '蒼藍龍息槍', type: 'magic', element: 'ice', power: 118, target: 'all' },
        { id: 'b5_cross', name: '帝國十字連突', type: 'phys', mult: 0.9, hits: 3, target: 'random' },
        { id: 'b5_spirit', name: '將軍戰意', type: 'buff', buff: 'atkDefUp', target: 'self' },
      ],
    },
  };
  const pr = presets[stage.id] || presets[1];
  return {
    uid: b.id,
    id: b.id,
    name: b.name,
    title: b.title,
    side: 'enemy',
    isBoss: true,
    isFinalBoss: false,
    isTrueBoss: false,
    maxHp: b.hp,
    hp: b.hp,
    baseStats: { ...pr.stats },
    skills: pr.skills,
    weakTo: pr.weakTo,
    passiveRegen: 0,
    phase2: false,
    charging: false,
    ailments: [],
    tempAilments: {},
    buffs: {},
    defending: false,
    expReward: b.exp,
    jpReward: b.jp,
    goldReward: b.gold,
    ngPlusDefeatQuote: b.ngPlusDefeatQuote,
  };
}

// 建立一般隨機遇敵 3 人人類小隊（依關卡微調數值曲線，確保 1～6 關體感紮實）
export function buildRandomEnemyTeam(stage) {
  const eligible = ENEMY_JOBS.filter((e) => (e.stages || []).includes(stage.id));
  const pool = eligible.length > 0 ? eligible : ENEMY_JOBS.slice(0, 10);
  const nameCounts = {};
  const hpScaleByStage = { 1: 1.0, 2: 1.95, 3: 1.0, 4: 1.65, 5: 1.0, 6: 1.38 };
  const statScaleByStage = { 1: 1.0, 2: 1.35, 3: 1.0, 4: 1.25, 5: 1.0, 6: 1.18 };
  const hpMult = hpScaleByStage[stage.id] || 1;
  const stMult = statScaleByStage[stage.id] || 1;

  const team = [];
  for (let i = 0; i < 3; i++) {
    const raw = pool[Math.floor(Math.random() * pool.length)];
    nameCounts[raw.name] = (nameCounts[raw.name] || 0) + 1;
    const suffix = ['A', 'B', 'C'][nameCounts[raw.name] - 1] || '';
    const maxHp = Math.round(raw.stats.hp * hpMult * (0.94 + Math.random() * 0.12));
    team.push({
      uid: `en_${i}_${raw.id}`,
      id: raw.id,
      baseName: raw.name,
      name: raw.name,
      suffix,
      role: raw.role,
      side: 'enemy',
      isBoss: false,
      maxHp,
      hp: maxHp,
      goldBonus: raw.goldBonus || 1,
      weakTo: raw.weakTo || null,
      baseStats: {
        atk: Math.round(raw.stats.atk * stMult),
        def: Math.round(raw.stats.def * stMult),
        matk: Math.round(raw.stats.matk * stMult),
        mdef: Math.round(raw.stats.mdef * stMult),
        agi: Math.round(raw.stats.agi * stMult),
        luk: Math.round((raw.stats.luk || 10) * stMult),
      },
      skills: raw.skills,
      ailments: [],
      tempAilments: {},
      buffs: {},
      defending: false,
    });
  }
  // 僅在同職出現超過 1 名時加上 A/B/C 後綴，畫面更清爽
  for (const e of team) {
    if (nameCounts[e.baseName] > 1) e.name = `${e.baseName}${e.suffix}`;
  }
  return team;
}

// 5 屬性相剋倍率判定
export function getElementMultiplier(element, target) {
  if (!element || element === 'none') return 1.0;
  if (target.weakTo && target.weakTo === element) return BALANCE_CONFIG.elementMultipliers.weak;
  // 魔族我方對光屬性略弱（1.2x 以免暴斃）、對暗屬性略具抗性（0.75x）
  if (target.side === 'player') {
    if (element === 'light') return 1.2;
    if (element === 'dark') return 0.75;
  }
  return 1.0;
}

// 敵方 AI 決策（支援治療低血隊友、復活、二階段覺醒、蓄力大招、隨機技能與普攻）
export function chooseEnemyAction(enemy, enemies, allies) {
  const aliveAllies = allies.filter((a) => a.hp > 0);
  const aliveEnemies = enemies.filter((e) => e.hp > 0);
  const deadEnemies = enemies.filter((e) => e.hp <= 0);

  if (enemy.isFinalBoss && enemy.charging) {
    enemy.charging = false;
    const ult = enemy.skills.find((s) => s.charge);
    if (ult) return { type: 'skill', skill: ult, targetIdx: 0 };
  }

  // 最終 Boss HP <= 50% 觸發「傳說覺醒」
  if (enemy.isFinalBoss && !enemy.phase2 && enemy.hp <= enemy.maxHp * 0.5) {
    const p2 = enemy.skills.find((s) => s.type === 'phase2');
    if (p2) return { type: 'skill', skill: p2, targetIdx: 0 };
  }

  const usable = (enemy.skills || []).filter((s) => {
    if (s.type === 'passiveRegen' || s.type === 'phase2') return false;
    if (s.cooldown && enemy.omniCooldown > 0) return false;
    if (s.type === 'revive' && deadEnemies.length === 0) return false;
    return true;
  });

  // 若有隊友陣亡且會復活術，優先復活
  const revSkill = usable.find((s) => s.type === 'revive');
  if (revSkill && deadEnemies.length > 0 && Math.random() < 0.65) {
    return { type: 'skill', skill: revSkill, targetAlly: deadEnemies[0] };
  }

  // 若有低血隊友或自身低血，高機率使用治癒技
  const lowMate = aliveEnemies.find((e) => e.hp < e.maxHp * 0.45);
  const healSkill = usable.find((s) => s.type === 'heal');
  if (healSkill && lowMate && Math.random() < (enemy.isBoss ? 0.55 : 0.65)) {
    if (healSkill.cooldown) enemy.omniCooldown = healSkill.cooldown;
    return { type: 'skill', skill: healSkill, targetAlly: healSkill.target === 'self' ? enemy : lowMate };
  }

  // Boss 75% 放技能、一般敵人 55% 放技能、其餘普通攻擊
  const skillRate = enemy.isBoss ? 0.78 : 0.55;
  if (usable.length > 0 && Math.random() < skillRate) {
    const nonHeal = usable.filter((s) => s.type !== 'heal' && s.type !== 'revive');
    const pool = nonHeal.length > 0 ? nonHeal : usable;
    const sk = pool[Math.floor(Math.random() * pool.length)];
    if (sk.charge && !enemy.charging) {
      enemy.charging = true;
      return { type: 'charge', skill: sk };
    }
    const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    return { type: 'skill', skill: sk, target };
  }

  const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
  return { type: 'attack', target };
}

// 嘗試施加異常狀態（檢查飾品免疫與 LUK/MND 抗性）
export function tryApplyAilment(attacker, target, ailmentId, baseChance) {
  if (!ailmentId || !STATUS_AILMENTS[ailmentId] || target.hp <= 0) return false;
  const tgtSt = getCombatStats(target);
  if (tgtSt.immuneAll || (tgtSt.immune || []).includes(ailmentId)) return false;

  const atkSt = getCombatStats(attacker);
  const chance = Math.max(0.1, Math.min(0.85, baseChance + (atkSt.luk - tgtSt.mnd * 0.5 - tgtSt.luk * 0.5) * 0.005));
  if (Math.random() > chance) return false;

  const meta = STATUS_AILMENTS[ailmentId];
  if (meta.persistsAfterBattle) {
    const arr = target.side === 'player' ? target.member.ailments : target.ailments;
    if (!arr.includes(ailmentId)) {
      arr.push(ailmentId);
      return true;
    }
    return false;
  }
  target.tempAilments[ailmentId] = ailmentId === 'stun' ? 1 : 2 + Math.floor(Math.random() * 2);
  return true;
}

// 取得戰勝結算：EXP、JP、金幣、升級（不回滿 HP/MP）與 ★MASTER 雙重獎勵
export function settleBattleVictory(state, stage, enemies, isBoss) {
  const goldBonusMult = state.party.reduce((acc, m) => {
    const item = m.equipment?.accessory ? ITEM_BY_ID[m.equipment.accessory] : null;
    return acc + (item?.goldBonus || 0);
  }, 1);

  let expGain = isBoss ? (enemies[0]?.expReward ?? stage.boss.exp) : stage.baseExp;
  let jpGain = isBoss ? (enemies[0]?.jpReward ?? stage.boss.jp) : stage.baseJp;
  let goldGain = isBoss ? (enemies[0]?.goldReward ?? stage.boss.gold) : stage.baseGold;

  if (!isBoss) {
    const merchantBoost = enemies.reduce((m, e) => Math.max(m, e.goldBonus || 1), 1);
    goldGain = Math.round(goldGain * merchantBoost * (0.9 + Math.random() * 0.25));
  }
  goldGain = Math.round(goldGain * goldBonusMult);

  state.gold += goldGain;
  if (state.statsLog) state.statsLog.battlesWon += 1;

  const levelUps = [];
  const masters = [];

  for (const m of state.party) {
    if (m.hp <= 0) continue; // 陣亡同伴不獲得 EXP 與 JP
    const expMult = m.isProtagonist ? BALANCE_CONFIG.protagonist.expMultiplier : 1;
    const jpMult = m.isProtagonist ? BALANCE_CONFIG.protagonist.jpMultiplier : 1;
    m.exp = (m.exp || 0) + Math.round(expGain * expMult);
    if (!m.jobJp) m.jobJp = {};
    m.jobJp[m.jobId] = (m.jobJp[m.jobId] || 0) + Math.round(jpGain * jpMult);

    // 升級判定：僅增上限不回滿 HP/MP
    while (m.level < BALANCE_CONFIG.maxLevel && m.exp >= getNextLevelExp(m.level)) {
      m.exp -= getNextLevelExp(m.level);
      m.level += 1;
      m.baseStats.maxHp += 7;
      m.baseStats.maxMp += 3;
      m.baseStats.str += 2;
      m.baseStats.vit += 2;
      m.baseStats.int += 2;
      m.baseStats.mnd += 1;
      m.baseStats.agi += 2;
      m.baseStats.luk += 1;
      levelUps.push(`${m.name} 升至 Lv.${m.level}！`);
    }

    // ★ MASTER 雙重獎勵判定（永久屬性加成＋技能繼承池解鎖）
    const job = PLAYER_JOB_MAP[m.jobId];
    const reqJp = BALANCE_CONFIG.jpMasterThreshold[job?.tier || 1] || 100;
    if (job && m.jobJp[m.jobId] >= reqJp && !(m.masteredJobs || []).includes(job.id)) {
      if (!m.masteredJobs) m.masteredJobs = [];
      m.masteredJobs.push(job.id);
      if (!m.masterStatBonuses) m.masterStatBonuses = { hp: 0, mp: 0, str: 0, vit: 0, int: 0, mnd: 0, agi: 0, luk: 0 };
      for (const [k, v] of Object.entries(job.masterBonus || {})) {
        m.masterStatBonuses[k] = (m.masterStatBonuses[k] || 0) + v;
      }
      masters.push(`★ ${m.name} 達成【${job.name}】MASTER！`);
    }
  }

  return { expGain, jpGain, goldGain, levelUps, masters };
}

// DQ 式團滅懲罰：金幣減半、保留所有已獲經驗／JP／Master／裝備、主角於暗黑聖堂復活
export function applyDqWipeoutPenalty(state) {
  const lostGold = Math.floor(state.gold * (1 - BALANCE_CONFIG.wipeoutGoldRetention));
  state.gold = Math.max(0, state.gold - lostGold);
  const hero = state.party[0];
  if (hero) {
    const st = calcMemberStats(hero);
    hero.hp = Math.max(1, Math.floor(st.maxHp * 0.5));
    hero.ailments = [];
  }
  return { lostGold };
}
