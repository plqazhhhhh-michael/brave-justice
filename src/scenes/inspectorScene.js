// 第一階段互動驗收室：用掌機十字鍵＋A/B 現場測試共用存檔、NG+ 繼承，以及瀏覽六大關、敵方 28 職、我方 27 職與裝備平衡參數

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';
import {
  createNewGameState,
  createNewGamePlusState,
  writeSave,
  loadSave,
  deleteSave,
  formatSaveSummary,
  SAVE_STORAGE_KEY,
} from '../core/save.js';
import { BALANCE_CONFIG, getNextLevelExp } from '../data/balance.js';
import { STAGES } from '../data/stages.js';
import { ENEMY_JOBS, FINAL_BOSSES } from '../data/enemies.js';
import { PROTAGONIST_JOBS, ALLY_JOBS, ALL_PLAYER_JOBS, PLAYER_JOB_MAP } from '../data/allies.js';
import { WEAPON_TYPES, ARMOR_TYPES, WEAPONS, ARMORS, ACCESSORIES, CONSUMABLES } from '../data/equipment.js';

const TABS = [
  { id: 'save', label: '存檔' },
  { id: 'stages', label: '六關' },
  { id: 'enemies', label: '敵28' },
  { id: 'allies', label: '我27' },
  { id: 'gear', label: '裝備' },
];

export class InspectorScene {
  constructor(app) {
    this.app = app;
    this.tabIndex = 0;
    this.cursors = [0, 0, 0, 0, 0];
    this.statusBanner = '◀▶換頁  ▲▼捲動  A執行  B回標題';
    this.enemyEntries = [
      ...ENEMY_JOBS,
      { ...FINAL_BOSSES.legendary_hero, tier: 4, origin: 'Boss', stages: [6], role: '普通線最終Boss' },
      { ...FINAL_BOSSES.first_hero, tier: 5, origin: '真Boss', stages: [6], role: '隱藏線初代勇者' },
    ];
    this.gearEntries = [
      { section: 'BALANCE', name: '1d100 事件與冷卻參數', detail: `遇敵12% 寶箱4% 陷阱2% 商人1.5% 安全80.5%` },
      { section: 'BALANCE', name: 'EXP/JP 雙軌成長樣本', detail: `Lv1->2需${getNextLevelExp(1)}EXP｜Lv20需${getNextLevelExp(20)}｜主角2倍` },
      ...WEAPONS.map((w) => ({
        section: '武器',
        name: `[${WEAPON_TYPES[w.kind]}] ${w.name}`,
        detail: `第${w.stage}關｜${w.price}G｜${w.atk ? `ATK+${w.atk} ` : ''}${w.matk ? `MATK+${w.matk} ` : ''}${w.heal ? `治癒+${w.heal} ` : ''}${w.rare ? '★傳說' : ''}`,
      })),
      ...ARMORS.map((a) => ({
        section: '防具',
        name: `[${ARMOR_TYPES[a.kind]}] ${a.name}`,
        detail: `第${a.stage}關｜${a.price}G｜DEF+${a.def || 0} MDEF+${a.mdef || 0}${a.rare ? ' ★傳說' : ''}`,
      })),
      ...ACCESSORIES.map((c) => ({
        section: '飾品',
        name: `[零副作用] ${c.name}`,
        detail: `第${c.stage}關｜${c.price}G｜${c.effect}`,
      })),
      ...CONSUMABLES.map((u) => ({
        section: '道具',
        name: `[${u.category}] ${u.name}`,
        detail: `${u.price}G｜${u.desc}`,
      })),
    ];
    this.saveActions = [
      { id: 'save_church', label: '建立開局存檔（暗黑聖堂）' },
      { id: 'phase2_midgame', label: '★測試檔：第3關＋3000G（測酒館/商店/轉職）' },
      { id: 'phase2_master', label: '★測試檔：滿MASTER（測轉生/隱藏職/繼承技）' },
      { id: 'save_ngplus', label: '模擬破關→二輪 NG+（保留主角）' },
      { id: 'toggle_true_end', label: '切換真結局標題彩蛋（晴朗綠地）' },
      { id: 'wipe_save', label: '清除目前存檔紀錄' },
    ];
  }

  onEnter() {
    this.app.refreshSavePreview();
    this.statusBanner = '◀▶換頁  ▲▼選擇  A執行  B回標題';
  }

  _currentListLength() {
    if (this.tabIndex === 0) return this.saveActions.length;
    if (this.tabIndex === 1) return STAGES.length;
    if (this.tabIndex === 2) return this.enemyEntries.length;
    if (this.tabIndex === 3) return ALL_PLAYER_JOBS.length;
    return this.gearEntries.length;
  }

  handleCommand(key) {
    if (key === 'CANCEL') {
      this.app.setScene('title');
      return;
    }
    if (key === 'LEFT') {
      this.tabIndex = (this.tabIndex + TABS.length - 1) % TABS.length;
      return;
    }
    if (key === 'RIGHT') {
      this.tabIndex = (this.tabIndex + 1) % TABS.length;
      return;
    }
    const len = this._currentListLength();
    if (key === 'UP') {
      this.cursors[this.tabIndex] = (this.cursors[this.tabIndex] + len - 1) % len;
      return;
    }
    if (key === 'DOWN') {
      this.cursors[this.tabIndex] = (this.cursors[this.tabIndex] + 1) % len;
      return;
    }
    if (key === 'CONFIRM' && this.tabIndex === 0) {
      this._runSaveAction(this.saveActions[this.cursors[0]].id);
    }
  }

  _runSaveAction(actionId) {
    if (actionId === 'save_church') {
      const state = createNewGameState();
      const res = writeSave(state, { type: 'church', stageId: 1, floor: 1 });
      this.app.refreshSavePreview();
      this.statusBanner = res.ok ? '已寫入暗黑聖堂存檔！' : `存檔失敗：${res.error}`;
    } else if (actionId === 'phase2_midgame') {
      const state = createNewGameState();
      state.unlockedStage = 3;
      state.gold = 3000;
      state.party[0].level = 14;
      state.party[0].masteredJobs = ['demon_heir'];
      state.party[0].ailments = ['poison'];
      state.party[0].hp = 24;
      state.party.push({
        uid: 'ally_test_orc',
        name: '巴爾克',
        isProtagonist: false,
        level: 12,
        exp: 0,
        jobId: 'armored_orc',
        jobJp: { armored_orc: 250 },
        masteredJobs: ['skeleton_soldier', 'armored_orc', 'flame_fiend'],
        inheritedSkills: [null, null],
        reincarnated: false,
        reincarnatedPath: null,
        masterStatBonuses: { hp: 15, mp: 10, str: 4, vit: 0, int: 4, mnd: 0, agi: 0, luk: 0 },
        baseStats: { maxHp: 96, maxMp: 38, str: 24, vit: 18, int: 16, mnd: 14, agi: 18, luk: 12 },
        hp: 0, // 預設陣亡，方便在暗黑聖堂測試「復活同伴」
        mp: 20,
        ailments: [],
        equipment: { weapon: 'wpn_sword_2', armor: 'arm_light_2', accessory: null },
      });
      writeSave(state, { type: 'church', stageId: 3, floor: 1 });
      this.app.refreshSavePreview();
      this.statusBanner = '已建立第3關測試檔！回標題按「繼續冒險」試玩';
    } else if (actionId === 'phase2_master') {
      const state = createNewGameState();
      state.unlockedStage = 6;
      state.gold = 9500;
      const hero = state.party[0];
      hero.level = 32;
      hero.jobId = 'destroyer_fiend';
      hero.masteredJobs = ['demon_heir', 'demon_blade', 'destroyer_fiend'];
      hero.baseStats = { maxHp: 280, maxMp: 110, str: 56, vit: 48, int: 42, mnd: 34, agi: 44, luk: 30 };
      hero.hp = 280;
      hero.mp = 110;
      writeSave(state, { type: 'church', stageId: 6, floor: 1 });
      this.app.refreshSavePreview();
      this.statusBanner = '已建立滿MASTER檔！進暗黑聖堂測轉生與繼承技';
    } else if (actionId === 'save_ngplus') {
      const completed = loadSave() || createNewGameState();
      const hero = completed.party[0];
      hero.level = 38;
      hero.jobId = 'lord_of_demon_realm';
      hero.reincarnated = true;
      hero.reincarnatedPath = 'physical';
      hero.masteredJobs = ['demon_heir', 'demon_blade', 'destroyer_fiend', 'abyssal_warlock', 'void_archfiend'];
      hero.equipment.weapon = 'wpn_legend_overlord';
      hero.baseStats = { maxHp: 380, maxMp: 165, str: 78, vit: 64, int: 76, mnd: 58, agi: 60, luk: 46 };
      completed.unlockedStage = 6;
      completed.trueEndingCleared = true;
      const ngState = createNewGamePlusState(completed);
      const res = writeSave(ngState);
      this.app.refreshSavePreview();
      this.statusBanner = res.ok
        ? `已轉入第${ngState.cycle}輪！主角Lv.${ngState.party[0].level}保留`
        : `失敗：${res.error}`;
    } else if (actionId === 'toggle_true_end') {
      const state = loadSave() || createNewGameState();
      state.trueEndingCleared = !state.trueEndingCleared;
      writeSave(state);
      this.app.refreshSavePreview();
      this.statusBanner = state.trueEndingCleared
        ? '真結局旗標 ON！回標題看晴朗綠地彩蛋'
        : '真結局旗標 OFF（恢復暗紫魔族夜空）';
    } else if (actionId === 'wipe_save') {
      deleteSave();
      this.app.refreshSavePreview();
      this.statusBanner = '已清除 localStorage 共用存檔';
    }
  }

  update() {}

  _renderTabs(ctx) {
    const tabW = 46;
    TABS.forEach((tab, idx) => {
      const x = 5 + idx * tabW;
      const active = idx === this.tabIndex;
      drawSfcWindow(ctx, x, 4, tabW - 2, 20, {
        fillTop: active ? '#3c2a0d' : '#101936',
        fillBot: active ? '#211504' : '#080c1c',
        highlight: active,
      });
      drawPixelText(ctx, tab.label, x + (tabW - 2) / 2, 9, {
        size: 9,
        color: active ? '#ffe878' : '#96a4c9',
        align: 'center',
      });
    });
  }

  _renderSaveTab(ctx) {
    const save = this.app.savedPreview;
    drawSfcWindow(ctx, 6, 28, 228, 56, { fillTop: '#112242', fillBot: '#081024' });
    drawPixelText(ctx, '共用存檔即時狀態（教會 ⇄ 迷宮樓梯）', 13, 34, {
      size: 9,
      color: '#ffe675',
    });
    drawPixelText(ctx, formatSaveSummary(save), 13, 49, {
      size: 9,
      color: save ? '#9df0ff' : '#8591b5',
      bold: false,
    });
    const hero = save?.party?.[0];
    const jobName = hero ? PLAYER_JOB_MAP[hero.jobId]?.name || hero.jobId : '—';
    const reinc = hero?.reincarnated ? '已轉生+20%' : '未轉生';
    const trueFlag = save?.trueEndingCleared ? '真結局彩蛋ON' : '普通標題';
    drawPixelText(ctx, `主角:${jobName}｜${reinc}｜${trueFlag}`, 13, 64, {
      size: 9,
      color: '#d8e2ff',
      bold: false,
    });

    // 操作選單
    drawSfcWindow(ctx, 6, 88, 228, 120);
    const cur = this.cursors[0];
    this.saveActions.forEach((act, idx) => {
      const y = 96 + idx * 18;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(12, y - 2, 216, 15);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: '#ffe159' });
      }
      drawPixelText(ctx, act.label, 25, y, {
        size: 9,
        color: sel ? '#fff2a6' : '#e6ecff',
        bold: sel,
      });
    });

    // 鮮豔黃底誘惑按鈕視覺預覽
    drawYellowTemptButton(ctx, 48, 213, 144, 24, '黃底按鈕預覽：下一層 / 我要回去', true);
  }

  _renderStagesTab(ctx) {
    const cur = this.cursors[1];
    const stage = STAGES[cur];

    // 上方清單（全部 6 關一次看全）
    drawSfcWindow(ctx, 6, 28, 228, 108);
    STAGES.forEach((s, idx) => {
      const y = 35 + idx * 16;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(12, y - 1, 216, 14);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: '#ffe159' });
      }
      drawPixelText(
        ctx,
        `第${s.id}關 ${s.name}  ${s.gridSize}×${s.gridSize}  ${s.floors}層`,
        24,
        y,
        { size: 9, color: sel ? '#fff2a6' : '#dfe7ff', bold: sel }
      );
    });

    // 下方詳情與 SFC 調色盤色票
    drawSfcWindow(ctx, 6, 140, 228, 102, { fillTop: '#161433', fillBot: '#09081a' });
    drawPixelText(ctx, `固定Boss：${stage.boss.name}`, 13, 147, { size: 9, color: '#ff96a8' });
    drawPixelText(
      ctx,
      `HP:${stage.boss.hp}｜建議Lv.${stage.recommendedLevel[0]}~${stage.recommendedLevel[1]}｜酒館T${stage.tavernTierUnlocked}`,
      13,
      161,
      { size: 9, color: '#bfe7ff', bold: false }
    );
    drawPixelText(ctx, 'SFC 專屬調色盤：', 13, 176, { size: 9, color: '#ffe675', bold: false });

    const swatchColors = Object.values(stage.palette);
    swatchColors.forEach((hex, i) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(13 + i * 26, 190, 22, 16);
      ctx.fillStyle = hex;
      ctx.fillRect(14 + i * 26, 191, 20, 14);
    });

    const quote = stage.boss.ngPlusDefeatQuote.slice(0, 22) + '…';
    drawPixelText(ctx, `二輪台詞：${quote}`, 13, 212, { size: 8, color: '#d4c2ff', bold: false });
    drawPixelText(ctx, `全6大關合計：21 層純 Roguelike 迷宮`, 13, 226, { size: 8, color: '#99aacf', bold: false });
  }

  _renderEnemiesTab(ctx) {
    const cur = this.cursors[2];
    const item = this.enemyEntries[cur];
    const total = this.enemyEntries.length;
    const windowSize = 6;
    const start = Math.max(0, Math.min(cur - 2, total - windowSize));

    drawSfcWindow(ctx, 6, 28, 228, 104);
    for (let i = 0; i < windowSize; i++) {
      const idx = start + i;
      if (idx >= total) break;
      const e = this.enemyEntries[idx];
      const y = 34 + i * 16;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(12, y - 1, 216, 14);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: '#ffe159' });
      }
      const tierTag = e.tier <= 3 ? `T${e.tier}` : e.tier === 4 ? '最終' : '隱藏';
      drawPixelText(
        ctx,
        `${String(idx + 1).padStart(2, '0')}.[${tierTag}] ${e.name} (${e.skills.length}技)`,
        24,
        y,
        { size: 9, color: sel ? '#fff2a6' : '#dfe7ff', bold: sel }
      );
    }

    drawSfcWindow(ctx, 6, 136, 228, 106, { fillTop: '#24122b', fillBot: '#0f0814' });
    drawPixelText(ctx, `${item.name}｜${item.role || item.title}`, 13, 143, {
      size: 9,
      color: '#ffae70',
    });
    const st = item.stats || {};
    drawPixelText(
      ctx,
      `HP:${item.hp || st.hp} ATK:${st.atk} MATK:${st.matk} AGI:${st.agi}`,
      13,
      157,
      { size: 8, color: '#b8e3ff', bold: false }
    );
    drawPixelText(ctx, `技能表（共 ${item.skills.length} 招）：`, 13, 171, {
      size: 8,
      color: '#ffe675',
      bold: false,
    });
    // 每行顯示 2~3 招技能名稱
    const skillNames = item.skills.map((sk) => sk.name);
    for (let r = 0; r < 3; r++) {
      const chunk = skillNames.slice(r * 3, r * 3 + 3).join('・');
      if (chunk) {
        drawPixelText(ctx, chunk, 13, 184 + r * 14, { size: 8, color: '#f2f5ff', bold: false });
      }
    }
    drawPixelText(
      ctx,
      `計數驗證：下10×2／中10×4／上8×6＋雙最終Boss`,
      13,
      228,
      { size: 8, color: '#a599c2', bold: false }
    );
  }

  _renderAlliesTab(ctx) {
    const cur = this.cursors[3];
    const item = ALL_PLAYER_JOBS[cur];
    const total = ALL_PLAYER_JOBS.length;
    const windowSize = 6;
    const start = Math.max(0, Math.min(cur - 2, total - windowSize));

    drawSfcWindow(ctx, 6, 28, 228, 104);
    for (let i = 0; i < windowSize; i++) {
      const idx = start + i;
      if (idx >= total) break;
      const j = ALL_PLAYER_JOBS[idx];
      const y = 34 + i * 16;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(12, y - 1, 216, 14);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: '#ffe159' });
      }
      const prefix = idx < PROTAGONIST_JOBS.length ? '主角' : j.hidden ? '★隱藏' : `同伴T${j.tier}`;
      drawPixelText(
        ctx,
        `${String(idx + 1).padStart(2, '0')}.[${prefix}] ${j.name} (${j.skills.length}技)`,
        24,
        y,
        { size: 9, color: sel ? '#fff2a6' : j.hidden ? '#ffd480' : '#dfe7ff', bold: sel }
      );
    }

    drawSfcWindow(ctx, 6, 136, 228, 106, { fillTop: '#12262e', fillBot: '#071117' });
    const wpns = item.weapons.map((w) => WEAPON_TYPES[w] || w).join('/');
    const arms = item.armors.map((a) => ARMOR_TYPES[a] || a).join('/');
    drawPixelText(ctx, `${item.name}（${item.hidden ? '隱藏複合／究極' : `T${item.tier}`}）`, 13, 143, {
      size: 9,
      color: '#7ef2c8',
    });
    drawPixelText(ctx, `武器:${wpns}｜防具:${arms}`, 13, 157, {
      size: 8,
      color: '#b8e8ff',
      bold: false,
    });
    const mb = Object.entries(item.masterBonus || {})
      .map(([k, v]) => `${k.toUpperCase()}+${v}`)
      .join(' ');
    drawPixelText(ctx, `★MASTER獎勵：${mb}`, 13, 170, {
      size: 8,
      color: '#ffe675',
      bold: false,
    });
    const skillNames = item.skills.map((sk) => sk.name);
    for (let r = 0; r < 3; r++) {
      const chunk = skillNames.slice(r * 3, r * 3 + 3).join('・');
      if (chunk) {
        drawPixelText(ctx, chunk, 13, 184 + r * 14, { size: 8, color: '#f2f5ff', bold: false });
      }
    }
    drawPixelText(
      ctx,
      `合計：主角${PROTAGONIST_JOBS.length}職＋同伴${ALLY_JOBS.length}職＝${ALL_PLAYER_JOBS.length}職`,
      13,
      228,
      { size: 8, color: '#90b8b5', bold: false }
    );
  }

  _renderGearTab(ctx) {
    const cur = this.cursors[4];
    const item = this.gearEntries[cur];
    const total = this.gearEntries.length;
    const windowSize = 7;
    const start = Math.max(0, Math.min(cur - 3, total - windowSize));

    drawSfcWindow(ctx, 6, 28, 228, 120);
    for (let i = 0; i < windowSize; i++) {
      const idx = start + i;
      if (idx >= total) break;
      const g = this.gearEntries[idx];
      const y = 34 + i * 16;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(12, y - 1, 216, 14);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: '#ffe159' });
      }
      drawPixelText(ctx, `${g.name}`, 24, y, {
        size: 9,
        color: sel ? '#fff2a6' : '#dfe7ff',
        bold: sel,
      });
    }

    drawSfcWindow(ctx, 6, 152, 228, 90, { fillTop: '#1b1d36', fillBot: '#0a0b1a' });
    drawPixelText(ctx, `${item.section}｜${item.name}`, 13, 160, {
      size: 9,
      color: '#ffe675',
    });
    drawPixelText(ctx, item.detail.slice(0, 28), 13, 178, {
      size: 9,
      color: '#d8f0ff',
      bold: false,
    });
    if (item.detail.length > 28) {
      drawPixelText(ctx, item.detail.slice(28, 56), 13, 193, {
        size: 9,
        color: '#d8f0ff',
        bold: false,
      });
    }
    drawPixelText(
      ctx,
      `總計：武${WEAPONS.length} 防${ARMORS.length} 飾${ACCESSORIES.length} 道${CONSUMABLES.length}｜冷卻:${BALANCE_CONFIG.dungeonEvents.cooldowns.encounterSteps}/${BALANCE_CONFIG.dungeonEvents.cooldowns.chestSteps}/${BALANCE_CONFIG.dungeonEvents.cooldowns.trapSteps}步`,
      13,
      224,
      { size: 8, color: '#9ca8cf', bold: false }
    );
  }

  render(ctx) {
    ctx.fillStyle = '#070914';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    this._renderTabs(ctx);
    if (this.tabIndex === 0) this._renderSaveTab(ctx);
    else if (this.tabIndex === 1) this._renderStagesTab(ctx);
    else if (this.tabIndex === 2) this._renderEnemiesTab(ctx);
    else if (this.tabIndex === 3) this._renderAlliesTab(ctx);
    else this._renderGearTab(ctx);

    // 底部狀態列
    drawSfcWindow(ctx, 6, 245, 228, 21, { fillTop: '#161229', fillBot: '#090712' });
    drawPixelText(ctx, this.statusBanner.slice(0, 30), SCREEN_W / 2, 251, {
      size: 8,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }
}
