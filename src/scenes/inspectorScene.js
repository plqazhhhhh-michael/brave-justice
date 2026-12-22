// 開發者驗收與全 27 職 SFC 大立繪檢閱室（360×560 滿版）：現場測試共用存檔、NG+ 繼承，並一鍵瀏覽六大關、敵方 28 職、我方 27 職立繪與裝備參數

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';
import { drawDemonPortrait } from '../core/portraits.js';
import {
  createNewGameState,
  createNewGamePlusState,
  writeSave,
  loadSave,
  deleteSave,
  formatSaveSummary,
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
      { section: 'BALANCE', name: '1d100 事件與冷卻參數', detail: '遇敵12% 寶箱4% 陷阱2% 商人1.5% 安全80.5%' },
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
        detail: `第${c.stage}關｜${c.price}G｜${c.desc || c.effect || ''}`,
      })),
      ...CONSUMABLES.map((u) => ({
        section: '道具',
        name: `[${u.category}] ${u.name}`,
        detail: `${u.price}G｜${u.desc}`,
      })),
    ];
    this.saveActions = [
      { id: 'save_church', label: '建立開局存檔（暗黑聖堂）' },
      { id: 'phase2_midgame', label: '★測試檔：第3關＋3000G（測酒館/商店）' },
      { id: 'phase2_master', label: '★測試檔：滿MASTER（測轉生/隱藏職）' },
      { id: 'test_battle_3v3', label: '⚔ 直接試玩：第1關 3v3 正統DQ戰鬥' },
      { id: 'test_battle_boss6', label: '👑 直接試玩：第6關王都最終 Boss 房' },
      { id: 'preview_ending_a', label: '🎬 預覽結局A：第一輪一般結局 (8FPS)' },
      { id: 'preview_ending_b', label: '🌅 預覽結局B：隱藏真結局翻轉 (8FPS)' },
      { id: 'preview_ending_c', label: '⚡ 預覽結局C：二輪NG+爆笑破關 (8FPS)' },
      { id: 'save_ngplus', label: '模擬破關→二輪 NG+（保留主角）' },
      { id: 'toggle_true_end', label: '切換真結局標題彩蛋（晴朗綠地）' },
      { id: 'wipe_save', label: '清除目前存檔紀錄' },
    ];
  }

  onEnter() {
    this.app.refreshSavePreview();
    this.statusBanner = '◀▶換頁（切「我27」看全立繪）  B回標題';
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
        hp: 0,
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
    } else if (actionId === 'test_battle_3v3') {
      const state = loadSave() || createNewGameState();
      if (state.party.length < 3) {
        state.party.push(
          {
            uid: 'ally_demo_1',
            name: '巴爾斯',
            isProtagonist: false,
            level: 4,
            exp: 0,
            jobId: 'skeleton_soldier',
            jobJp: { skeleton_soldier: 60 },
            masteredJobs: [],
            inheritedSkills: [null, null],
            reincarnated: false,
            masterStatBonuses: { hp: 0, mp: 0, str: 0, vit: 0, int: 0, mnd: 0, agi: 0, luk: 0 },
            baseStats: { maxHp: 68, maxMp: 22, str: 16, vit: 15, int: 9, mnd: 10, agi: 11, luk: 9 },
            hp: 68,
            mp: 22,
            ailments: [],
            equipment: { weapon: 'wpn_sword_1', armor: 'arm_heavy_1', accessory: null },
          },
          {
            uid: 'ally_demo_2',
            name: '莉莉娜',
            isProtagonist: false,
            level: 4,
            exp: 0,
            jobId: 'imp',
            jobJp: { imp: 60 },
            masteredJobs: [],
            inheritedSkills: [null, null],
            reincarnated: false,
            masterStatBonuses: { hp: 0, mp: 0, str: 0, vit: 0, int: 0, mnd: 0, agi: 0, luk: 0 },
            baseStats: { maxHp: 52, maxMp: 36, str: 9, vit: 9, int: 18, mnd: 13, agi: 14, luk: 12 },
            hp: 52,
            mp: 36,
            ailments: [],
            equipment: { weapon: 'wpn_staff_1', armor: 'arm_robe_1', accessory: null },
          }
        );
      }
      this.app.gameState = state;
      this.app.enterDungeon(1, 1, false);
      const d = this.app.scenes.dungeon;
      this.app.startBattle({
        stage: STAGES[0],
        isBoss: false,
        dungeonBg: { stage: d.stage, floor: d.floor, player: { ...d.player } },
      });
    } else if (actionId === 'test_battle_boss6') {
      const state = createNewGameState();
      state.unlockedStage = 6;
      state.gold = 9500;
      const hero = state.party[0];
      hero.level = 42;
      hero.jobId = 'lord_of_demon_realm';
      hero.reincarnated = true;
      hero.reincarnatedPath = 'physical';
      hero.masteredJobs = ['demon_heir', 'demon_blade', 'destroyer_fiend', 'abyssal_warlock', 'void_archfiend', 'lord_of_demon_realm'];
      hero.equipment = { weapon: 'wpn_legend_overlord', armor: 'arm_legend_heir', accessory: 'acc_6_emblem' };
      hero.baseStats = { maxHp: 460, maxMp: 220, str: 92, vit: 78, int: 88, mnd: 74, agi: 68, luk: 52 };
      hero.hp = 540;
      hero.mp = 260;
      state.party.push(
        {
          uid: 'ally_boss_1',
          name: '黑曜皇',
          isProtagonist: false,
          level: 40,
          exp: 0,
          jobId: 'demon_dragon_knight',
          jobJp: { demon_dragon_knight: 450 },
          masteredJobs: ['demon_dragon_knight'],
          inheritedSkills: [null, null],
          reincarnated: false,
          masterStatBonuses: { hp: 20, mp: 12, str: 6, vit: 0, int: 6, mnd: 0, agi: 0, luk: 0 },
          baseStats: { maxHp: 410, maxMp: 140, str: 84, vit: 70, int: 62, mnd: 54, agi: 60, luk: 40 },
          hp: 430,
          mp: 152,
          ailments: [],
          equipment: { weapon: 'wpn_legend_dragon', armor: 'arm_legend_dragon', accessory: 'acc_6_crown' },
        },
        {
          uid: 'ally_boss_2',
          name: '幽蘭賢',
          isProtagonist: false,
          level: 40,
          exp: 0,
          jobId: 'netherworld_sage',
          jobJp: { netherworld_sage: 450 },
          masteredJobs: ['netherworld_sage'],
          inheritedSkills: [null, null],
          reincarnated: false,
          masterStatBonuses: { hp: 0, mp: 24, str: 0, vit: 0, int: 6, mnd: 6, agi: 0, luk: 0 },
          baseStats: { maxHp: 340, maxMp: 230, str: 42, vit: 52, int: 86, mnd: 84, agi: 58, luk: 44 },
          hp: 340,
          mp: 254,
          ailments: [],
          equipment: { weapon: 'wpn_legend_tome', armor: 'arm_legend_oracle', accessory: 'acc_6_core' },
        }
      );
      this.app.gameState = state;
      this.app.startBattle({ stage: STAGES[5], isBoss: true });
    } else if (actionId === 'preview_ending_a' || actionId === 'preview_ending_b' || actionId === 'preview_ending_c') {
      const state = loadSave() || createNewGameState();
      state.unlockedStage = 6;
      const hero = state.party[0];
      if (hero.level < 38) {
        hero.level = 42;
        hero.jobId = actionId === 'preview_ending_a' ? 'destroyer_fiend' : 'lord_of_demon_realm';
        hero.reincarnated = actionId !== 'preview_ending_a';
        hero.equipment.weapon = 'wpn_legend_overlord';
        hero.baseStats = { maxHp: 460, maxMp: 220, str: 92, vit: 78, int: 88, mnd: 74, agi: 68, luk: 52 };
        hero.hp = 460;
        hero.mp = 220;
      }
      this.app.gameState = state;
      const type = actionId === 'preview_ending_a' ? 'normal' : actionId === 'preview_ending_b' ? 'true' : 'ngplus';
      this.app.startEnding(type, { previewMode: true });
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
    const tabW = 68;
    TABS.forEach((tab, idx) => {
      const x = 10 + idx * tabW;
      const active = idx === this.tabIndex;
      drawSfcWindow(ctx, x, 8, tabW - 2, 32, {
        fillTop: active ? '#3c2a0d' : '#101936',
        fillBot: active ? '#211504' : '#080c1c',
        highlight: active,
      });
      drawPixelText(ctx, tab.label, x + (tabW - 2) / 2, 16, {
        size: 13,
        color: active ? '#ffe878' : '#96a4c9',
        align: 'center',
      });
    });
  }

  _renderSaveTab(ctx) {
    const save = this.app.savedPreview;
    drawSfcWindow(ctx, 10, 48, 340, 104, { fillTop: '#112242', fillBot: '#081024' });
    drawPixelText(ctx, '共用存檔即時狀態（教會 ⇄ 迷宮樓梯）', 22, 60, { size: 13, color: '#ffe675' });
    drawPixelText(ctx, formatSaveSummary(save), 22, 88, {
      size: 13,
      color: save ? '#9df0ff' : '#8591b5',
      bold: false,
    });
    const hero = save?.party?.[0];
    const jobName = hero ? PLAYER_JOB_MAP[hero.jobId]?.name || hero.jobId : '—';
    const reinc = hero?.reincarnated ? '已轉生+20%' : '未轉生';
    const trueFlag = save?.trueEndingCleared ? '真結局彩蛋ON' : '普通標題';
    drawPixelText(ctx, `主角:${jobName}｜${reinc}｜${trueFlag}`, 22, 116, {
      size: 12,
      color: '#d8e2ff',
      bold: false,
    });

    drawSfcWindow(ctx, 10, 162, 340, 278);
    const cur = this.cursors[0];
    const winSize = 6;
    const start = Math.max(0, Math.min(cur - 2, Math.max(0, this.saveActions.length - winSize)));
    for (let i = 0; i < winSize; i++) {
      const idx = start + i;
      if (idx >= this.saveActions.length) break;
      const act = this.saveActions[idx];
      const y = 178 + i * 42;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(18, y - 5, 324, 30);
        drawPixelText(ctx, '▶', 22, y, { size: 14, color: '#ffe159' });
      }
      drawPixelText(ctx, act.label, 42, y, {
        size: 13,
        color: sel ? '#fff2a6' : '#e6ecff',
        bold: sel,
      });
    }

    drawYellowTemptButton(ctx, 56, 452, 248, 42, '黃底誘惑按鈕預覽：下一層 / 我要回去', true);
  }

  _renderStagesTab(ctx) {
    const cur = this.cursors[1];
    const stage = STAGES[cur];

    drawSfcWindow(ctx, 10, 48, 340, 224);
    STAGES.forEach((s, idx) => {
      const y = 62 + idx * 34;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(18, y - 4, 324, 26);
        drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
      }
      drawPixelText(ctx, `第${s.id}關 ${s.name}   ${s.gridSize}×${s.gridSize}   ${s.floors}層`, 40, y, {
        size: 13,
        color: sel ? '#fff2a6' : '#dfe7ff',
        bold: sel,
      });
    });

    drawSfcWindow(ctx, 10, 282, 340, 222, { fillTop: '#161433', fillBot: '#09081a' });
    drawPixelText(ctx, `固定 Boss：${stage.boss.name}`, 22, 298, { size: 15, color: '#ff96a8' });
    drawPixelText(
      ctx,
      `HP:${stage.boss.hp}｜建議 Lv.${stage.recommendedLevel[0]}～${stage.recommendedLevel[1]}｜酒館 T${stage.tavernTierUnlocked}`,
      22,
      328,
      { size: 12, color: '#bfe7ff', bold: false }
    );
    drawPixelText(ctx, 'SFC 專屬調色盤：', 22, 358, { size: 13, color: '#ffe675', bold: false });

    const swatchColors = Object.values(stage.palette);
    swatchColors.forEach((hex, i) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(22 + i * 38, 384, 32, 24);
      ctx.fillStyle = hex;
      ctx.fillRect(24 + i * 38, 386, 28, 20);
    });

    const quote = stage.boss.ngPlusDefeatQuote.slice(0, 22) + '…';
    drawPixelText(ctx, `二輪彩蛋台詞：${quote}`, 22, 426, { size: 12, color: '#d4c2ff', bold: false });
    drawPixelText(ctx, '全 6 大關合計：21 層純 Roguelike 迷宮', 22, 458, { size: 12, color: '#99aacf', bold: false });
  }

  _renderEnemiesTab(ctx) {
    const cur = this.cursors[2];
    const item = this.enemyEntries[cur];
    const total = this.enemyEntries.length;
    const windowSize = 7;
    const start = Math.max(0, Math.min(cur - 3, total - windowSize));

    drawSfcWindow(ctx, 10, 48, 340, 232);
    for (let i = 0; i < windowSize; i++) {
      const idx = start + i;
      if (idx >= total) break;
      const e = this.enemyEntries[idx];
      const y = 60 + i * 30;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(18, y - 4, 324, 24);
        drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
      }
      const tierTag = e.tier <= 3 ? `T${e.tier}` : e.tier === 4 ? '最終' : '隱藏';
      drawPixelText(ctx, `${String(idx + 1).padStart(2, '0')}.[${tierTag}] ${e.name} (${e.skills.length}技)`, 40, y, {
        size: 13,
        color: sel ? '#fff2a6' : '#dfe7ff',
        bold: sel,
      });
    }

    drawSfcWindow(ctx, 10, 290, 340, 214, { fillTop: '#24122b', fillBot: '#0f0814' });
    drawPixelText(ctx, `${item.name}｜${item.role || item.title}`, 22, 306, { size: 14, color: '#ffae70' });
    const st = item.stats || {};
    drawPixelText(ctx, `HP:${item.hp || st.hp}  ATK:${st.atk}  MATK:${st.matk}  AGI:${st.agi}`, 22, 336, {
      size: 12,
      color: '#b8e3ff',
      bold: false,
    });
    drawPixelText(ctx, `技能表（共 ${item.skills.length} 招）：`, 22, 366, { size: 12, color: '#ffe675', bold: false });
    const skillNames = item.skills.map((sk) => sk.name);
    for (let r = 0; r < 3; r++) {
      const chunk = skillNames.slice(r * 3, r * 3 + 3).join('・');
      if (chunk) {
        drawPixelText(ctx, chunk, 22, 392 + r * 24, { size: 12, color: '#f2f5ff', bold: false });
      }
    }
    drawPixelText(ctx, '計數驗證：下10×2／中10×4／上8×6＋雙最終Boss', 22, 474, { size: 11, color: '#a599c2', bold: false });
  }

  _renderAlliesTab(ctx) {
    const cur = this.cursors[3];
    const item = ALL_PLAYER_JOBS[cur];
    const total = ALL_PLAYER_JOBS.length;
    const windowSize = 7;
    const start = Math.max(0, Math.min(cur - 3, total - windowSize));

    drawSfcWindow(ctx, 10, 48, 340, 232);
    for (let i = 0; i < windowSize; i++) {
      const idx = start + i;
      if (idx >= total) break;
      const j = ALL_PLAYER_JOBS[idx];
      const y = 60 + i * 30;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(18, y - 4, 324, 24);
        drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
      }
      const prefix = idx < PROTAGONIST_JOBS.length ? '主角' : j.hidden ? '★隱藏' : `同伴T${j.tier}`;
      drawPixelText(ctx, `${String(idx + 1).padStart(2, '0')}.[${prefix}] ${j.name} (${j.skills.length}技)`, 40, y, {
        size: 13,
        color: sel ? '#fff2a6' : j.hidden ? '#ffd480' : '#dfe7ff',
        bold: sel,
      });
    }

    // 下方直接展示 104×104 SFC 精緻大立繪 ＋ 職業完整情報！
    drawSfcWindow(ctx, 10, 290, 340, 214, { fillTop: '#12262e', fillBot: '#071117' });
    drawDemonPortrait(ctx, item.id, 22, 310, 104, { highlight: Boolean(item.hidden) });

    const wpns = item.weapons.map((w) => WEAPON_TYPES[w] || w).join('/');
    const arms = item.armors.map((a) => ARMOR_TYPES[a] || a).join('/');
    drawPixelText(ctx, `${item.name}`, 138, 304, { size: 16, color: '#7ef2c8' });
    drawPixelText(ctx, item.hidden ? '★ 隱藏究極／複合上級' : `T${item.tier} 魔族職業`, 138, 328, {
      size: 12,
      color: '#ffd480',
      bold: false,
    });
    drawPixelText(ctx, `武器：${wpns}`, 138, 350, { size: 11, color: '#b8e8ff', bold: false });
    drawPixelText(ctx, `防具：${arms}`, 138, 370, { size: 11, color: '#b8e8ff', bold: false });

    const mb = Object.entries(item.masterBonus || {})
      .map(([k, v]) => `${k.toUpperCase()}+${v}`)
      .join(' ');
    drawPixelText(ctx, `★MASTER：${mb}`, 138, 392, { size: 11, color: '#ffe675', bold: false });

    const skillNames = item.skills.map((sk) => sk.name);
    drawPixelText(ctx, `技能：${skillNames.slice(0, 3).join('・')}`, 22, 430, { size: 12, color: '#f2f5ff', bold: false });
    if (skillNames.length > 3) {
      drawPixelText(ctx, `　　　${skillNames.slice(3, 6).join('・')}`, 22, 452, { size: 12, color: '#f2f5ff', bold: false });
    }
    drawPixelText(
      ctx,
      `合計：主角${PROTAGONIST_JOBS.length}職＋同伴${ALLY_JOBS.length}職＝${ALL_PLAYER_JOBS.length}職 SFC 全立繪`,
      22,
      478,
      { size: 11, color: '#90b8b5', bold: false }
    );
  }

  _renderGearTab(ctx) {
    const cur = this.cursors[4];
    const item = this.gearEntries[cur];
    const total = this.gearEntries.length;
    const windowSize = 8;
    const start = Math.max(0, Math.min(cur - 3, total - windowSize));

    drawSfcWindow(ctx, 10, 48, 340, 260);
    for (let i = 0; i < windowSize; i++) {
      const idx = start + i;
      if (idx >= total) break;
      const g = this.gearEntries[idx];
      const y = 60 + i * 30;
      const sel = idx === cur;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(18, y - 4, 324, 24);
        drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
      }
      drawPixelText(ctx, g.name, 40, y, {
        size: 13,
        color: sel ? '#fff2a6' : '#dfe7ff',
        bold: sel,
      });
    }

    drawSfcWindow(ctx, 10, 318, 340, 186, { fillTop: '#1b1d36', fillBot: '#0a0b1a' });
    drawPixelText(ctx, `${item.section}｜${item.name}`, 22, 336, { size: 14, color: '#ffe675' });
    drawPixelText(ctx, item.detail.slice(0, 25), 22, 370, { size: 13, color: '#d8f0ff', bold: false });
    if (item.detail.length > 25) {
      drawPixelText(ctx, item.detail.slice(25, 50), 22, 398, { size: 13, color: '#d8f0ff', bold: false });
    }
    drawPixelText(
      ctx,
      `總計：武${WEAPONS.length} 防${ARMORS.length} 飾${ACCESSORIES.length} 道${CONSUMABLES.length}`,
      22,
      442,
      { size: 12, color: '#9ca8cf', bold: false }
    );
    drawPixelText(
      ctx,
      `冷卻步數：遇敵${BALANCE_CONFIG.dungeonEvents.cooldowns.encounterSteps}／寶箱${BALANCE_CONFIG.dungeonEvents.cooldowns.chestSteps}／陷阱${BALANCE_CONFIG.dungeonEvents.cooldowns.trapSteps}`,
      22,
      468,
      { size: 12, color: '#9ca8cf', bold: false }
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

    drawSfcWindow(ctx, 10, 514, 340, 36, { fillTop: '#161229', fillBot: '#090712' });
    drawPixelText(ctx, this.statusBanner.slice(0, 28), SCREEN_W / 2, 524, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }
}
