// 2.1 魔族據點主畫面（100% 魔族風格城鎮＋四大主選項）與「開始冒險」六大關點亮／鎖定選關畫面 ＋ 隊伍立繪狀態檢視

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';
import { drawDemonTownBackdrop, drawDemonPortrait } from '../core/portraits.js';
import { calcMemberStats } from '../core/partyLogic.js';
import { STAGES } from '../data/stages.js';
import { PLAYER_JOB_MAP } from '../data/allies.js';
import { ITEM_BY_ID } from '../data/equipment.js';

const MAIN_MENU = [
  { id: 'tavern', label: '暗影酒場（招募／編成／酒客）', scene: 'tavern' },
  { id: 'shop', label: '魔鍛黑市（買賣裝備／道具）', scene: 'shop' },
  { id: 'church', label: '暗黑聖堂（存檔／轉職／技能）', scene: 'church' },
  { id: 'adventure', label: '開始冒險（選擇六大關出征）', scene: null },
  { id: 'party_status', label: '隊伍狀態（立繪／裝備／屬性）', scene: null },
];

export class TownScene {
  constructor(app) {
    this.app = app;
    this.mode = 'hub'; // 'hub' | 'stage_select' | 'party_status' | 'stage_launch_preview'
    this.cursor = 0;
    this.stageCursor = 0;
    this.statusMemberCursor = 0;
    this.banner = '歡迎回到魔族據點！請選擇建築或開始冒險';
  }

  onEnter() {
    this.mode = 'hub';
    this.banner = '▲▼選擇建築  A進入  B回標題';
  }

  handleCommand(key) {
    const state = this.app.gameState;
    if (!state) return;

    if (this.mode === 'stage_launch_preview') {
      if (key === 'CANCEL' || key === 'CONFIRM') {
        this.mode = 'stage_select';
      }
      return;
    }

    if (this.mode === 'stage_select') {
      if (key === 'CANCEL') {
        this.mode = 'hub';
        this.banner = '已返回魔族據點';
        return;
      }
      if (key === 'UP') {
        this.stageCursor = (this.stageCursor + STAGES.length - 1) % STAGES.length;
      } else if (key === 'DOWN') {
        this.stageCursor = (this.stageCursor + 1) % STAGES.length;
      } else if (key === 'CONFIRM') {
        const stage = STAGES[this.stageCursor];
        if (stage.id > state.unlockedStage) {
          this.banner = `第${stage.id}關尚未解鎖！需先擊敗第${stage.id - 1}關 Boss`;
          return;
        }
        this.mode = 'stage_launch_preview';
      }
      return;
    }

    if (this.mode === 'party_status') {
      if (key === 'CANCEL') {
        this.mode = 'hub';
        return;
      }
      const len = state.party.length;
      if (key === 'LEFT' || key === 'UP') {
        this.statusMemberCursor = (this.statusMemberCursor + len - 1) % len;
      } else if (key === 'RIGHT' || key === 'DOWN') {
        this.statusMemberCursor = (this.statusMemberCursor + 1) % len;
      }
      return;
    }

    // hub 模式
    if (key === 'CANCEL') {
      this.app.setScene('title');
      return;
    }
    if (key === 'UP') {
      this.cursor = (this.cursor + MAIN_MENU.length - 1) % MAIN_MENU.length;
    } else if (key === 'DOWN') {
      this.cursor = (this.cursor + 1) % MAIN_MENU.length;
    } else if (key === 'CONFIRM') {
      const item = MAIN_MENU[this.cursor];
      if (item.scene) {
        this.app.setScene(item.scene);
      } else if (item.id === 'adventure') {
        this.mode = 'stage_select';
        this.stageCursor = Math.min(state.unlockedStage - 1, STAGES.length - 1);
        this.banner = '▲▼選擇已點亮關卡  A出征  B返回';
      } else if (item.id === 'party_status') {
        this.statusMemberCursor = 0;
        this.mode = 'party_status';
      }
    }
  }

  update() {}

  _renderPartyStrip(ctx, state) {
    // 3 人魔族隊伍簡明狀態條
    const cardW = 74;
    for (let i = 0; i < 3; i++) {
      const x = 6 + i * 77;
      const m = state.party[i];
      drawSfcWindow(ctx, x, 108, cardW, 44, {
        fillTop: m ? '#121d42' : '#0f101f',
        fillBot: '#070a18',
        highlight: Boolean(m && m.hp <= 0),
      });
      if (!m) {
        drawPixelText(ctx, '空位', x + cardW / 2, 120, { size: 9, color: '#616c8c', align: 'center', bold: false });
        drawPixelText(ctx, '(酒場招募)', x + cardW / 2, 134, { size: 8, color: '#4c5570', align: 'center', bold: false });
        continue;
      }
      const st = calcMemberStats(m);
      const job = PLAYER_JOB_MAP[m.jobId];
      drawPixelText(ctx, m.name.slice(0, 5), x + 5, 113, {
        size: 8,
        color: m.hp <= 0 ? '#ff6b7a' : m.isProtagonist ? '#ffe675' : '#e8f0ff',
      });
      drawPixelText(ctx, `Lv${m.level} ${job?.name?.slice(0, 4) || ''}`, x + 5, 125, {
        size: 8,
        color: '#9ad8ff',
        bold: false,
      });
      drawPixelText(ctx, `H${m.hp}/${st.maxHp}`, x + 5, 137, {
        size: 8,
        color: m.hp <= 0 ? '#ff6b7a' : '#8affb0',
        bold: false,
      });
    }
  }

  _renderStageSelect(ctx, state) {
    ctx.fillStyle = 'rgba(5, 6, 14, 0.84)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    drawSfcWindow(ctx, 6, 8, 228, 26, { fillTop: '#2b1238', fillBot: '#14081d', highlight: true });
    drawPixelText(ctx, '進軍傳送門・選擇六大關', SCREEN_W / 2, 15, {
      size: 11,
      color: '#ffe675',
      align: 'center',
    });

    // 六大關一次全列：已解鎖點亮、未解鎖暗色鎖定
    drawSfcWindow(ctx, 6, 38, 228, 140);
    STAGES.forEach((stage, idx) => {
      const y = 46 + idx * 21;
      const unlocked = stage.id <= state.unlockedStage;
      const sel = idx === this.stageCursor;

      if (sel) {
        ctx.fillStyle = unlocked ? 'rgba(255, 222, 89, 0.18)' : 'rgba(120, 120, 150, 0.15)';
        ctx.fillRect(12, y - 2, 216, 17);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: unlocked ? '#ffe159' : '#7b829e' });
      }

      // 關卡小色票（已解鎖亮色、未解鎖暗灰）
      ctx.fillStyle = unlocked ? stage.palette.accent : '#2a2c38';
      ctx.fillRect(25, y + 1, 8, 9);

      const lockTag = unlocked ? '●' : '🔒';
      drawPixelText(
        ctx,
        `${lockTag} 第${stage.id}關 ${stage.name}`,
        37,
        y,
        {
          size: 9,
          color: unlocked ? (sel ? '#fff4a8' : '#f0f5ff') : '#5d637a',
          bold: unlocked && sel,
        }
      );

      drawPixelText(
        ctx,
        `${stage.floors}層 ${stage.gridSize}×${stage.gridSize}`,
        222,
        y,
        {
          size: 8,
          color: unlocked ? '#8ee0ff' : '#4a4f63',
          align: 'right',
          bold: false,
        }
      );
    });

    // 下方選中關卡情報
    const selected = STAGES[this.stageCursor];
    const isUnlocked = selected.id <= state.unlockedStage;
    drawSfcWindow(ctx, 6, 182, 228, 58, { fillTop: '#151936', fillBot: '#090b1a' });
    drawPixelText(
      ctx,
      isUnlocked ? `目標Boss：${selected.boss.name}` : `【未解鎖】請先征服第${selected.id - 1}關`,
      13,
      190,
      { size: 9, color: isUnlocked ? '#ff9ea8' : '#7c839e' }
    );
    drawPixelText(
      ctx,
      `建議等級 Lv.${selected.recommendedLevel[0]}~${selected.recommendedLevel[1]}｜純 Roguelike 隨機迷宮`,
      13,
      206,
      { size: 8, color: isUnlocked ? '#cde6ff' : '#5f667d', bold: false }
    );
    drawPixelText(
      ctx,
      isUnlocked ? '按「A 確定」進入迷宮（每步擲骰隨機事件）' : '依序破關才能點亮後續傳送門',
      13,
      221,
      { size: 8, color: isUnlocked ? '#ffe570' : '#6f7791', bold: false }
    );

    if (this.mode === 'stage_launch_preview') {
      ctx.fillStyle = 'rgba(4, 5, 12, 0.72)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 18, 86, 204, 96, { highlight: true });
      drawPixelText(ctx, `準備進軍：第${selected.id}關 ${selected.name}`, SCREEN_W / 2, 96, {
        size: 10,
        color: '#ffe675',
        align: 'center',
      });
      drawPixelText(ctx, `規格：${selected.gridSize}×${selected.gridSize}｜共 ${selected.floors} 層`, SCREEN_W / 2, 114, {
        size: 9,
        color: '#a8ecff',
        align: 'center',
        bold: false,
      });
      drawPixelText(ctx, '第一人稱純 Roguelike 迷宮探索引擎', SCREEN_W / 2, 130, {
        size: 9,
        color: '#e8eeff',
        align: 'center',
        bold: false,
      });
      drawPixelText(ctx, '將於「第三階段」正式開啟！', SCREEN_W / 2, 144, {
        size: 9,
        color: '#ffbe6b',
        align: 'center',
      });
      drawYellowTemptButton(ctx, 64, 158, 112, 18, 'A／B 返回選關', true);
    }
  }

  _renderPartyStatus(ctx, state) {
    ctx.fillStyle = '#070914';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    const m = state.party[this.statusMemberCursor] || state.party[0];
    const job = PLAYER_JOB_MAP[m.jobId];
    const st = calcMemberStats(m);

    drawSfcWindow(ctx, 6, 6, 228, 22, { fillTop: '#24143b', fillBot: '#120921', highlight: true });
    drawPixelText(
      ctx,
      `隊伍狀態 (${this.statusMemberCursor + 1}/${state.party.length})  ◀▶切換  B返回`,
      SCREEN_W / 2,
      12,
      { size: 9, color: '#ffe675', align: 'center' }
    );

    // 上半：SFC 48×48 角色立繪 ＋ 基本身分與轉生標記
    drawSfcWindow(ctx, 6, 32, 228, 72);
    drawDemonPortrait(ctx, m.jobId, 14, 42, 48);

    drawPixelText(ctx, `${m.name}  Lv.${m.level}`, 70, 39, { size: 11, color: '#fff3a8' });
    drawPixelText(ctx, `職業：${job?.name || m.jobId}`, 70, 55, { size: 9, color: '#9ee8ff', bold: false });
    const reincText = m.reincarnated
      ? `★已轉生(${m.reincarnatedPath === 'physical' ? '物理' : '魔法'}) +20%`
      : m.isProtagonist
      ? '特性：雙倍經驗值(2x EXP)'
      : `已 MASTER：${(m.masteredJobs || []).length} 職`;
    drawPixelText(ctx, reincText, 70, 69, { size: 8, color: m.reincarnated ? '#ff9de2' : '#c9d6ff', bold: false });
    drawPixelText(ctx, `HP ${m.hp}/${st.maxHp}  MP ${m.mp}/${st.maxMp}`, 70, 84, {
      size: 9,
      color: '#8effb2',
      bold: false,
    });

    // 中段：6 維屬性 ＋ 戰鬥攻防數值
    drawSfcWindow(ctx, 6, 108, 228, 66, { fillTop: '#101d3b', fillBot: '#080e21' });
    drawPixelText(ctx, `STR:${st.str}  VIT:${st.vit}  INT:${st.int}`, 14, 116, { size: 9, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `MND:${st.mnd}  AGI:${st.agi}  LUK:${st.luk}`, 14, 132, { size: 9, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `ATK:${st.atk}  DEF:${st.def}  MATK:${st.matk}  MDEF:${st.mdef}`, 14, 150, {
      size: 9,
      color: '#ffe575',
    });

    // 下段：三格裝備 ＋ 2 格自選繼承技能
    drawSfcWindow(ctx, 6, 178, 228, 86, { fillTop: '#19132e', fillBot: '#0a0717' });
    const wpnName = m.equipment?.weapon ? ITEM_BY_ID[m.equipment.weapon]?.name : '（無）';
    const armName = m.equipment?.armor ? ITEM_BY_ID[m.equipment.armor]?.name : '（無）';
    const accName = m.equipment?.accessory ? ITEM_BY_ID[m.equipment.accessory]?.name : '（無）';
    drawPixelText(ctx, `武：${wpnName}`, 14, 185, { size: 8, color: '#ffd89e', bold: false });
    drawPixelText(ctx, `防：${armName}`, 124, 185, { size: 8, color: '#a8dcff', bold: false });
    drawPixelText(ctx, `飾：${accName}`, 14, 199, { size: 8, color: '#d9b8ff', bold: false });

    const inhNames = (m.inheritedSkills || []).map((skId) => {
      if (!skId) return '空槽';
      for (const j of Object.values(PLAYER_JOB_MAP)) {
        const found = j.skills.find((s) => s.id === skId);
        if (found) return found.name;
      }
      return skId;
    });
    drawPixelText(ctx, `繼承技能(2格)：${inhNames[0]} ／ ${inhNames[1]}`, 14, 217, {
      size: 8,
      color: '#ffe675',
      bold: false,
    });
    const curSkills = (job?.skills || []).slice(0, 3).map((s) => s.name).join('・');
    drawPixelText(ctx, `本職技能：${curSkills}`, 14, 233, { size: 8, color: '#c4d2f5', bold: false });
    drawPixelText(ctx, `異常：${(m.ailments || []).length ? m.ailments.join(',') : '健康'}`, 14, 247, {
      size: 8,
      color: '#92f5b8',
      bold: false,
    });
  }

  render(ctx, t) {
    const state = this.app.gameState;
    if (!state) return;

    if (this.mode === 'party_status') {
      this._renderPartyStatus(ctx, state);
      return;
    }

    drawDemonTownBackdrop(ctx, t);

    // 頂部據點資訊條
    drawSfcWindow(ctx, 6, 4, 228, 22, { fillTop: '#241038', fillBot: '#12071e', highlight: true });
    const cycleLabel = state.cycle > 1 ? `二輪(NG+)` : '第一輪';
    drawPixelText(ctx, `魔族據點・${cycleLabel}`, 13, 10, { size: 9, color: '#ffe675' });
    drawPixelText(ctx, `${state.gold}G｜解鎖:${state.unlockedStage}/6`, 226, 10, {
      size: 9,
      color: '#9ee8ff',
      align: 'right',
      bold: false,
    });

    this._renderPartyStrip(ctx, state);

    // 四大主選項 ＋ 隊伍狀態
    drawSfcWindow(ctx, 6, 155, 228, 88);
    MAIN_MENU.forEach((item, idx) => {
      const y = 162 + idx * 16;
      const sel = idx === this.cursor && this.mode === 'hub';
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(12, y - 1, 216, 14);
        drawPixelText(ctx, '▶', 14, y, { size: 9, color: '#ffe159' });
      }
      drawPixelText(ctx, item.label, 25, y, {
        size: 9,
        color: sel ? '#fff2a6' : item.id === 'adventure' ? '#ffae70' : '#e6ecff',
        bold: sel,
      });
    });

    drawSfcWindow(ctx, 6, 246, 228, 20, { fillTop: '#161029', fillBot: '#090614' });
    drawPixelText(ctx, this.banner.slice(0, 28), SCREEN_W / 2, 251, {
      size: 8,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });

    if (this.mode === 'stage_select' || this.mode === 'stage_launch_preview') {
      this._renderStageSelect(ctx, state);
    }
  }
}
