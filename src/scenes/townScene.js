// 2.1 魔族據點主畫面（360×560 滿版 SFC 100% 魔族城鎮＋3 人隊伍帶頭像狀態條＋五大主選項）與六大關選關、隊伍大立繪狀態頁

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
        this.mode = 'hub';
        this.app.enterDungeon(stage.id, 1, false);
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

  _drawBar(ctx, x, y, w, h, ratio, color, bg = '#151b33') {
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = '#05070f';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = bg;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * clamped), h - 2);
  }

  _renderPartyStrip(ctx, state) {
    // 3 人魔族隊伍狀態卡片（附迷你 SFC 立繪與 HP/MP 條）
    const cardW = 110;
    const cardY = 248;
    const cardH = 80;
    for (let i = 0; i < 3; i++) {
      const x = 10 + i * 115;
      const m = state.party[i];
      drawSfcWindow(ctx, x, cardY, cardW, cardH, {
        fillTop: m ? '#121d42' : '#0f101f',
        fillBot: '#070a18',
        highlight: Boolean(m && m.hp <= 0),
        alpha: 0.92,
      });
      if (!m) {
        drawPixelText(ctx, '空位', x + cardW / 2, cardY + 24, { size: 13, color: '#6b7799', align: 'center', bold: false });
        drawPixelText(ctx, '暗影酒場招募', x + cardW / 2, cardY + 46, { size: 11, color: '#4d5673', align: 'center', bold: false });
        continue;
      }
      const st = calcMemberStats(m);
      const job = PLAYER_JOB_MAP[m.jobId];
      drawDemonPortrait(ctx, m.jobId, x + 7, cardY + 8, 36, { highlight: m.isProtagonist });

      drawPixelText(ctx, m.name.slice(0, 4), x + 47, cardY + 9, {
        size: 12,
        color: m.hp <= 0 ? '#ff6b7a' : m.isProtagonist ? '#ffe675' : '#e8f0ff',
      });
      drawPixelText(ctx, `Lv${m.level}`, x + 47, cardY + 26, {
        size: 11,
        color: '#9ad8ff',
        bold: false,
      });
      drawPixelText(ctx, (job?.name || '').slice(0, 6), x + 7, cardY + 47, {
        size: 10,
        color: '#c6d6ff',
        bold: false,
      });
      drawPixelText(ctx, `HP ${m.hp}/${st.maxHp}`, x + 7, cardY + 59, {
        size: 10,
        color: m.hp <= 0 ? '#ff6b7a' : '#8affb0',
        bold: false,
      });
      this._drawBar(ctx, x + 7, cardY + 71, cardW - 14, 4, m.hp / Math.max(1, st.maxHp), m.hp <= 0 ? '#ff4d6d' : '#4de88a');
    }
  }

  _renderStageSelect(ctx, state) {
    ctx.fillStyle = 'rgba(5, 6, 14, 0.86)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    drawSfcWindow(ctx, 10, 12, 340, 40, { fillTop: '#2b1238', fillBot: '#14081d', highlight: true });
    drawPixelText(ctx, '進軍傳送門・選擇六大關', SCREEN_W / 2, 24, {
      size: 16,
      color: '#ffe675',
      align: 'center',
    });

    // 六大關一次全列：已解鎖點亮、未解鎖暗色鎖定
    drawSfcWindow(ctx, 10, 60, 340, 272);
    STAGES.forEach((stage, idx) => {
      const y = 74 + idx * 42;
      const unlocked = stage.id <= state.unlockedStage;
      const sel = idx === this.stageCursor;

      if (sel) {
        ctx.fillStyle = unlocked ? 'rgba(255, 222, 89, 0.2)' : 'rgba(120, 120, 150, 0.16)';
        ctx.fillRect(18, y - 5, 324, 32);
        drawPixelText(ctx, '▶', 22, y + 1, { size: 14, color: unlocked ? '#ffe159' : '#7b829e' });
      }

      // 關卡色票
      ctx.fillStyle = '#05070f';
      ctx.fillRect(40, y + 1, 14, 16);
      ctx.fillStyle = unlocked ? stage.palette.accent : '#2a2c38';
      ctx.fillRect(41, y + 2, 12, 14);

      const lockTag = unlocked ? '●' : '🔒';
      drawPixelText(ctx, `${lockTag} 第${stage.id}關 ${stage.name}`, 60, y + 1, {
        size: 14,
        color: unlocked ? (sel ? '#fff4a8' : '#f0f5ff') : '#5d637a',
        bold: unlocked && sel,
      });

      drawPixelText(ctx, `${stage.floors}層 ${stage.gridSize}×${stage.gridSize}`, 336, y + 2, {
        size: 12,
        color: unlocked ? '#8ee0ff' : '#4a4f63',
        align: 'right',
        bold: false,
      });
    });

    // 下方選中關卡詳細情報
    const selected = STAGES[this.stageCursor];
    const isUnlocked = selected.id <= state.unlockedStage;
    drawSfcWindow(ctx, 10, 342, 340, 160, { fillTop: '#151936', fillBot: '#090b1a' });
    drawPixelText(
      ctx,
      isUnlocked ? `固定 Boss：${selected.boss.name}` : `【未解鎖】請先征服第${selected.id - 1}關`,
      22,
      358,
      { size: 14, color: isUnlocked ? '#ff9ea8' : '#7c839e' }
    );
    drawPixelText(
      ctx,
      `建議等級 Lv.${selected.recommendedLevel[0]}～${selected.recommendedLevel[1]}`,
      22,
      386,
      { size: 13, color: isUnlocked ? '#cde6ff' : '#5f667d', bold: false }
    );
    drawPixelText(
      ctx,
      `規模：${selected.gridSize}×${selected.gridSize} 隨機迷宮｜共 ${selected.floors} 層`,
      22,
      412,
      { size: 13, color: isUnlocked ? '#cde6ff' : '#5f667d', bold: false }
    );
    drawPixelText(
      ctx,
      '每步擲骰觸發：遇敵／寶箱／陷阱／迷宮商人',
      22,
      438,
      { size: 12, color: isUnlocked ? '#a9b9de' : '#555c73', bold: false }
    );
    drawPixelText(
      ctx,
      isUnlocked ? '按「A 確定」進入迷宮  ｜  「B 取消」返回據點' : '依序擊敗各關 Boss 才能點亮後續傳送門',
      22,
      468,
      { size: 12, color: isUnlocked ? '#ffe570' : '#6f7791', bold: false }
    );

    drawSfcWindow(ctx, 10, 514, 340, 36, { fillTop: '#161029', fillBot: '#090614' });
    drawPixelText(ctx, this.banner.slice(0, 26), SCREEN_W / 2, 524, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });

    if (this.mode === 'stage_launch_preview') {
      ctx.fillStyle = 'rgba(4, 5, 12, 0.74)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 24, 174, 312, 186, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, `準備進軍：第${selected.id}關 ${selected.name}`, SCREEN_W / 2, 194, {
        size: 15,
        color: '#ffe675',
        align: 'center',
      });
      drawPixelText(ctx, `規格：${selected.gridSize}×${selected.gridSize}｜共 ${selected.floors} 層`, SCREEN_W / 2, 224, {
        size: 13,
        color: '#a8ecff',
        align: 'center',
        bold: false,
      });
      drawPixelText(ctx, '第一人稱純 Roguelike 迷宮探索引擎', SCREEN_W / 2, 254, {
        size: 13,
        color: '#e8eeff',
        align: 'center',
        bold: false,
      });
      drawPixelText(ctx, '將於「第三階段」正式開啟！', SCREEN_W / 2, 278, {
        size: 13,
        color: '#ffbe6b',
        align: 'center',
      });
      drawYellowTemptButton(ctx, 88, 310, 184, 34, 'A／B 返回選關', true);
    }
  }

  _renderPartyStatus(ctx, state) {
    ctx.fillStyle = '#070914';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    const m = state.party[this.statusMemberCursor] || state.party[0];
    const job = PLAYER_JOB_MAP[m.jobId];
    const st = calcMemberStats(m);

    drawSfcWindow(ctx, 10, 8, 340, 34, { fillTop: '#24143b', fillBot: '#120921', highlight: true });
    drawPixelText(
      ctx,
      `隊伍狀態 (${this.statusMemberCursor + 1}/${state.party.length})  ◀▶切換  B返回`,
      SCREEN_W / 2,
      18,
      { size: 13, color: '#ffe675', align: 'center' }
    );

    // 上半：SFC 超精細 112×112 角色大立繪 ＋ 基本身分與 HP/MP 條
    drawSfcWindow(ctx, 10, 50, 340, 140);
    drawDemonPortrait(ctx, m.jobId, 20, 64, 112, { highlight: m.isProtagonist });

    drawPixelText(ctx, `${m.name}`, 144, 62, { size: 17, color: '#fff3a8' });
    drawPixelText(ctx, `Lv.${m.level}  ${job?.name || m.jobId}`, 144, 86, { size: 13, color: '#9ee8ff', bold: false });

    const reincText = m.reincarnated
      ? `★已轉生(${m.reincarnatedPath === 'physical' ? '物理' : '魔法'}) +20%`
      : m.isProtagonist
      ? '特性：雙倍經驗值 (2x EXP)'
      : `已 ★MASTER：${(m.masteredJobs || []).length} 職`;
    drawPixelText(ctx, reincText, 144, 108, { size: 12, color: m.reincarnated ? '#ff9de2' : '#c9d6ff', bold: false });

    drawPixelText(ctx, `HP  ${m.hp} / ${st.maxHp}`, 144, 130, { size: 12, color: '#8effb2', bold: false });
    this._drawBar(ctx, 144, 146, 192, 6, m.hp / Math.max(1, st.maxHp), '#4de88a');

    drawPixelText(ctx, `MP  ${m.mp} / ${st.maxMp}`, 144, 158, { size: 12, color: '#8ae3ff', bold: false });
    this._drawBar(ctx, 144, 174, 192, 6, m.mp / Math.max(1, st.maxMp), '#56c2ff');

    // 中段：6 維基礎屬性 ＋ 戰鬥攻防數值
    drawSfcWindow(ctx, 10, 198, 340, 128, { fillTop: '#101d3b', fillBot: '#080e21' });
    drawPixelText(ctx, '【基礎屬性與戰鬥能力】', 22, 210, { size: 13, color: '#ffe675' });
    drawPixelText(ctx, `STR 力量：${st.str}`, 22, 236, { size: 13, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `VIT 體力：${st.vit}`, 186, 236, { size: 13, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `INT 智力：${st.int}`, 22, 258, { size: 13, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `MND 精神：${st.mnd}`, 186, 258, { size: 13, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `AGI 敏捷：${st.agi}`, 22, 280, { size: 13, color: '#f0f5ff', bold: false });
    drawPixelText(ctx, `LUK 幸運：${st.luk}`, 186, 280, { size: 13, color: '#f0f5ff', bold: false });

    drawPixelText(ctx, `ATK ${st.atk}   DEF ${st.def}   MATK ${st.matk}   MDEF ${st.mdef}`, 22, 304, {
      size: 13,
      color: '#ffe575',
    });

    // 下段：三格裝備 ＋ 2 格自選繼承技能 ＋ 本職技能清單
    drawSfcWindow(ctx, 10, 334, 340, 216, { fillTop: '#19132e', fillBot: '#0a0717' });
    const wpnName = m.equipment?.weapon ? ITEM_BY_ID[m.equipment.weapon]?.name : '（未裝備）';
    const armName = m.equipment?.armor ? ITEM_BY_ID[m.equipment.armor]?.name : '（未裝備）';
    const accName = m.equipment?.accessory ? ITEM_BY_ID[m.equipment.accessory]?.name : '（未裝備）';

    drawPixelText(ctx, '【三格裝備】', 22, 346, { size: 13, color: '#ffe675' });
    drawPixelText(ctx, `武器：${wpnName}`, 22, 369, { size: 13, color: '#ffd89e', bold: false });
    drawPixelText(ctx, `防具：${armName}`, 22, 391, { size: 13, color: '#a8dcff', bold: false });
    drawPixelText(ctx, `飾品：${accName}`, 22, 413, { size: 13, color: '#d9b8ff', bold: false });

    const inhNames = (m.inheritedSkills || []).map((skId) => {
      if (!skId) return '空槽';
      for (const j of Object.values(PLAYER_JOB_MAP)) {
        const found = j.skills.find((s) => s.id === skId);
        if (found) return found.name;
      }
      return skId;
    });
    drawPixelText(ctx, `繼承技(2格)：${inhNames[0]} ／ ${inhNames[1]}`, 22, 444, {
      size: 12,
      color: '#ffe675',
      bold: false,
    });

    const skills = (job?.skills || []).map((s) => s.name);
    drawPixelText(ctx, `本職技：${skills.slice(0, 3).join('・')}`, 22, 468, { size: 12, color: '#c4d2f5', bold: false });
    if (skills.length > 3) {
      drawPixelText(ctx, `　　　　${skills.slice(3, 6).join('・')}`, 22, 489, { size: 12, color: '#c4d2f5', bold: false });
    }
    drawPixelText(ctx, `狀態異常：${(m.ailments || []).length ? m.ailments.join('、') : '健康正常'}`, 22, 518, {
      size: 12,
      color: (m.ailments || []).length ? '#ff8a9c' : '#92f5b8',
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
    drawSfcWindow(ctx, 10, 8, 340, 32, { fillTop: '#241038', fillBot: '#12071e', highlight: true, alpha: 0.9 });
    const cycleLabel = state.cycle > 1 ? '二輪(NG+)' : '第一輪';
    drawPixelText(ctx, `魔族據點・${cycleLabel}`, 20, 17, { size: 13, color: '#ffe675' });
    drawPixelText(ctx, `${state.gold}G｜解鎖:${state.unlockedStage}/6`, 340, 17, {
      size: 13,
      color: '#9ee8ff',
      align: 'right',
      bold: false,
    });

    // 中間 y=44..244 留白 200px 完整欣賞 SFC 16-bit 魔族據點城鎮全景！

    this._renderPartyStrip(ctx, state);

    // 五大主選項視窗
    drawSfcWindow(ctx, 10, 336, 340, 172, { alpha: 0.92 });
    MAIN_MENU.forEach((item, idx) => {
      const y = 349 + idx * 31;
      const sel = idx === this.cursor && this.mode === 'hub';
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(18, y - 4, 324, 25);
        drawPixelText(ctx, '▶', 22, y, { size: 14, color: '#ffe159' });
      }
      drawPixelText(ctx, item.label, 42, y, {
        size: 14,
        color: sel ? '#fff2a6' : item.id === 'adventure' ? '#ffae70' : '#e6ecff',
        bold: sel,
      });
    });

    drawSfcWindow(ctx, 10, 514, 340, 36, { fillTop: '#161029', fillBot: '#090614', alpha: 0.92 });
    drawPixelText(ctx, this.banner.slice(0, 26), SCREEN_W / 2, 524, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });

    if (this.mode === 'stage_select' || this.mode === 'stage_launch_preview') {
      this._renderStageSelect(ctx, state);
    }
  }
}
