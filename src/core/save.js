// 單一共用存檔核心（localStorage）：教會與迷宮樓梯共用同一份紀錄 ＋ 第二輪（NG+）主角繼承引擎

import { BALANCE_CONFIG } from '../data/balance.js';

export const SAVE_STORAGE_KEY = 'brave_justice_sfc_save_v1';
export const SAVE_SCHEMA_VERSION = 1;

export function createProtagonist() {
  return {
    uid: 'hero_protagonist',
    name: '魔王後裔',
    isProtagonist: true,
    level: 1,
    exp: 0,
    jobId: 'demon_heir',
    jobJp: { demon_heir: 0 },
    masteredJobs: [],
    inheritedSkills: [null, null], // 最多 2 格自選（限已 MASTER 職業）
    reincarnated: false,
    reincarnatedPath: null, // 'physical' | 'magic' | null
    masterStatBonuses: { hp: 0, mp: 0, str: 0, vit: 0, int: 0, mnd: 0, agi: 0, luk: 0 },
    baseStats: { maxHp: 46, maxMp: 18, str: 11, vit: 9, int: 11, mnd: 8, agi: 10, luk: 9 },
    hp: 46,
    mp: 18,
    ailments: [],
    equipment: {
      weapon: 'wpn_sword_1',
      armor: 'arm_light_1',
      accessory: null,
    },
  };
}

export function createNewGameState() {
  return {
    version: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    cycle: 1, // 1 = 第一輪, 2+ = 第二輪（New Game+）
    trueEndingCleared: false,
    location: {
      type: 'church', // 'church' | 'stairs'（共用同一份存檔，讀取時依此位置恢復）
      stageId: 1,
      floor: 1,
    },
    unlockedStage: 1, // 1..6，依序逐關點亮
    clearedBosses: [],
    gold: BALANCE_CONFIG.startingGold,
    party: [createProtagonist()], // 現役上限 3 人（主角固定第 1 格，開局去酒館招 2 位下級同伴）
    tavernRoster: [], // 寄存名冊上限 10 人
    inventory: {
      item_hp_1: 3, // 魔藥草 x3
      item_antidote: 1, // 萬能魔液 x1
      item_escape: 1, // 歸城煙霧 x1
    },
    armory: [], // 未裝備之武器／防具／裝飾品清單
    statsLog: {
      stepsTaken: 0,
      battlesWon: 0,
      chestsOpened: 0,
      trapsTriggered: 0,
      merchantsMet: 0,
    },
  };
}

// 第二輪（New Game+）引擎：僅保留主角破關當下等級、職業（含轉生／技能／Master）與身上裝備，其餘全面重置回開局
export function createNewGamePlusState(completedState) {
  const fresh = createNewGameState();
  const prevHero = completedState.party.find((m) => m.isProtagonist) || completedState.party[0];
  const carriedHero = JSON.parse(JSON.stringify(prevHero));
  carriedHero.hp = carriedHero.baseStats.maxHp + (carriedHero.masterStatBonuses?.hp || 0);
  carriedHero.mp = carriedHero.baseStats.maxMp + (carriedHero.masterStatBonuses?.mp || 0);
  carriedHero.ailments = [];

  fresh.cycle = (completedState.cycle || 1) + 1;
  fresh.trueEndingCleared = Boolean(completedState.trueEndingCleared);
  fresh.party = [carriedHero];
  fresh.savedAt = new Date().toISOString();
  return fresh;
}

export function hasSave() {
  try {
    return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
  } catch (_) {
    return false;
  }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SAVE_SCHEMA_VERSION) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

export function writeSave(state, locationOverride = null) {
  try {
    const payload = JSON.parse(JSON.stringify(state));
    if (locationOverride) {
      payload.location = { ...payload.location, ...locationOverride };
    }
    payload.savedAt = new Date().toISOString();
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, savedAt: payload.savedAt, location: payload.location };
  } catch (err) {
    return { ok: false, error: err?.message || '儲存失敗' };
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    return true;
  } catch (_) {
    return false;
  }
}

export function formatSaveSummary(save) {
  if (!save) return '尚無冒險紀錄';
  const hero = save.party?.[0];
  const locText =
    save.location?.type === 'stairs'
      ? `第${save.location.stageId}關 B${save.location.floor}F 樓梯`
      : '暗黑聖堂';
  const cycleTag = save.cycle > 1 ? `二輪(NG+) ` : '';
  return `${cycleTag}Lv.${hero?.level || 1}｜${locText}｜${save.gold}G`;
}
