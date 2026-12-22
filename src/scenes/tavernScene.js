// 2.2 暗影酒場（360×560 滿版 SFC 魔族酒館）：正式 SFC 室內場景、隨機招募含超大立繪預覽、隊伍編成＆10 人寄存名冊＋二次確認刪除、3 位喝酒魔族說書路人

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText } from '../core/sfcDraw.js';
import { drawTavernInterior, drawDemonPortrait } from '../core/portraits.js';
import { generateTavernCandidates, getTavernUnlockedTier } from '../core/partyLogic.js';
import { TAVERN_PATRONS } from '../data/stages.js';
import { PLAYER_JOB_MAP } from '../data/allies.js';
import { BALANCE_CONFIG } from '../data/balance.js';

const TAVERN_MENU = [
  { id: 'recruit', label: '招募魔族同伴（隨機生成＋立繪）' },
  { id: 'roster', label: '隊伍編成＆寄存名冊（上限 10 人）' },
  { id: 'patrons', label: '與喝酒路人交談（打聽歷史局勢）' },
  { id: 'leave', label: '離開暗影酒場' },
];

export class TavernScene {
  constructor(app) {
    this.app = app;
    this.mode = 'menu'; // 'menu' | 'recruit' | 'roster' | 'roster_action' | 'confirm_delete' | 'patrons' | 'patron_talk'
    this.menuCursor = 0;
    this.candidates = [];
    this.recruitCursor = 0;
    this.rosterCursor = 0;
    this.rosterActionCursor = 0;
    this.deleteConfirmCursor = 1; // 預設停在「取消」防誤刪
    this.patronCursor = 0;
    this.msg = '老惡魔酒保：「想找幫手，還是聽酒客說古？」';
  }

  onEnter() {
    this.mode = 'menu';
    this.menuCursor = 0;
    this.candidates = generateTavernCandidates(this.app.gameState?.unlockedStage || 1, 4);
    this.msg = '老惡魔酒保：「歡迎來到暗影酒場！」';
  }

  _allRosterList(state) {
    return [
      ...state.party.map((m, idx) => ({ member: m, location: 'party', index: idx })),
      ...state.tavernRoster.map((m, idx) => ({ member: m, location: 'roster', index: idx })),
    ];
  }

  handleCommand(key) {
    const state = this.app.gameState;
    if (!state) return;

    if (this.mode === 'menu') {
      if (key === 'CANCEL') {
        this.app.setScene('town');
        return;
      }
      if (key === 'UP') {
        this.menuCursor = (this.menuCursor + TAVERN_MENU.length - 1) % TAVERN_MENU.length;
      } else if (key === 'DOWN') {
        this.menuCursor = (this.menuCursor + 1) % TAVERN_MENU.length;
      } else if (key === 'CONFIRM') {
        const sel = TAVERN_MENU[this.menuCursor].id;
        if (sel === 'leave') {
          this.app.setScene('town');
        } else if (sel === 'recruit') {
          this.candidates = generateTavernCandidates(state.unlockedStage, 4);
          this.recruitCursor = 0;
          this.mode = 'recruit';
          const tier = getTavernUnlockedTier(state.unlockedStage);
          const tierLabel = tier === 3 ? '上/中/下級' : tier === 2 ? '中/下級' : '下級';
          this.msg = `開放招募：${tierLabel}（▲▼瀏覽 A招募）`;
        } else if (sel === 'roster') {
          this.rosterCursor = 0;
          this.mode = 'roster';
          this.msg = `現役 ${state.party.length}/3｜寄存 ${state.tavernRoster.length}/${BALANCE_CONFIG.maxTavernRoster}`;
        } else if (sel === 'patrons') {
          this.patronCursor = 0;
          this.mode = 'patrons';
          this.msg = '選擇要搭話的喝酒魔族路人';
        }
      }
      return;
    }

    if (this.mode === 'recruit') {
      const totalItems = this.candidates.length + 1;
      if (key === 'CANCEL') {
        this.mode = 'menu';
        return;
      }
      if (key === 'UP' || key === 'LEFT') {
        this.recruitCursor = (this.recruitCursor + totalItems - 1) % totalItems;
      } else if (key === 'DOWN' || key === 'RIGHT') {
        this.recruitCursor = (this.recruitCursor + 1) % totalItems;
      } else if (key === 'CONFIRM') {
        if (this.recruitCursor === this.candidates.length) {
          this.candidates = generateTavernCandidates(state.unlockedStage, 4);
          this.recruitCursor = 0;
          this.msg = '已重新召集一批新的魔族候選人！';
          return;
        }
        const cand = this.candidates[this.recruitCursor];
        if (!cand) return;
        if (state.gold < cand.recruitCost) {
          this.msg = `金幣不足！需要 ${cand.recruitCost}G（目前 ${state.gold}G）`;
          return;
        }
        if (state.party.length < BALANCE_CONFIG.maxPartySize) {
          state.gold -= cand.recruitCost;
          const member = { ...cand };
          delete member.recruitCost;
          state.party.push(member);
          this.candidates.splice(this.recruitCursor, 1);
          this.recruitCursor = Math.min(this.recruitCursor, this.candidates.length);
          this.msg = `${member.name} 已加入現役隊伍！（${state.party.length}/3）`;
        } else if (state.tavernRoster.length < BALANCE_CONFIG.maxTavernRoster) {
          state.gold -= cand.recruitCost;
          const member = { ...cand };
          delete member.recruitCost;
          state.tavernRoster.push(member);
          this.candidates.splice(this.recruitCursor, 1);
          this.recruitCursor = Math.min(this.recruitCursor, this.candidates.length);
          this.msg = `隊伍已滿！${member.name} 已存入寄存名冊（${state.tavernRoster.length}/10）`;
        } else {
          this.msg = '隊伍(3)與寄存名冊(10)皆已滿！請先除名多餘同伴';
        }
      }
      return;
    }

    if (this.mode === 'roster') {
      const list = this._allRosterList(state);
      if (key === 'CANCEL') {
        this.mode = 'menu';
        return;
      }
      if (key === 'UP') {
        this.rosterCursor = (this.rosterCursor + list.length - 1) % list.length;
      } else if (key === 'DOWN') {
        this.rosterCursor = (this.rosterCursor + 1) % list.length;
      } else if (key === 'CONFIRM') {
        const entry = list[this.rosterCursor];
        if (!entry) return;
        if (entry.member.isProtagonist) {
          this.msg = '魔王後裔（主角）固定出戰，不可離隊或刪除！';
          return;
        }
        this.rosterActionCursor = 0;
        this.mode = 'roster_action';
      }
      return;
    }

    if (this.mode === 'roster_action') {
      const list = this._allRosterList(state);
      const entry = list[this.rosterCursor];
      if (!entry) {
        this.mode = 'roster';
        return;
      }
      if (key === 'CANCEL') {
        this.mode = 'roster';
        return;
      }
      if (key === 'UP' || key === 'DOWN') {
        this.rosterActionCursor = this.rosterActionCursor === 0 ? 1 : 0;
      } else if (key === 'CONFIRM') {
        if (this.rosterActionCursor === 0) {
          if (entry.location === 'party') {
            if (state.tavernRoster.length >= BALANCE_CONFIG.maxTavernRoster) {
              this.msg = '寄存名冊已滿 10 人，無法轉為寄存！';
              this.mode = 'roster';
              return;
            }
            const [moved] = state.party.splice(entry.index, 1);
            state.tavernRoster.push(moved);
            this.msg = `${moved.name} 已改為酒館寄存`;
          } else {
            if (state.party.length >= BALANCE_CONFIG.maxPartySize) {
              this.msg = '現役隊伍已滿 3 人！請先將一位隊員轉為寄存';
              this.mode = 'roster';
              return;
            }
            const [moved] = state.tavernRoster.splice(entry.index, 1);
            state.party.push(moved);
            this.msg = `${moved.name} 已編入現役隊伍！`;
          }
          this.rosterCursor = Math.min(this.rosterCursor, this._allRosterList(state).length - 1);
          this.mode = 'roster';
        } else {
          this.deleteConfirmCursor = 1;
          this.mode = 'confirm_delete';
        }
      }
      return;
    }

    if (this.mode === 'confirm_delete') {
      const list = this._allRosterList(state);
      const entry = list[this.rosterCursor];
      if (key === 'CANCEL') {
        this.mode = 'roster';
        return;
      }
      if (key === 'LEFT' || key === 'RIGHT' || key === 'UP' || key === 'DOWN') {
        this.deleteConfirmCursor = this.deleteConfirmCursor === 0 ? 1 : 0;
      } else if (key === 'CONFIRM') {
        if (this.deleteConfirmCursor === 0 && entry) {
          if (entry.location === 'party') {
            state.party.splice(entry.index, 1);
          } else {
            state.tavernRoster.splice(entry.index, 1);
          }
          this.msg = `已將 ${entry.member.name} 永久除名（釋出名額）`;
          this.rosterCursor = Math.max(0, Math.min(this.rosterCursor, this._allRosterList(state).length - 1));
        }
        this.mode = 'roster';
      }
      return;
    }

    if (this.mode === 'patrons') {
      if (key === 'CANCEL') {
        this.mode = 'menu';
        return;
      }
      if (key === 'UP') {
        this.patronCursor = (this.patronCursor + TAVERN_PATRONS.length - 1) % TAVERN_PATRONS.length;
      } else if (key === 'DOWN') {
        this.patronCursor = (this.patronCursor + 1) % TAVERN_PATRONS.length;
      } else if (key === 'CONFIRM') {
        this.mode = 'patron_talk';
      }
      return;
    }

    if (this.mode === 'patron_talk') {
      if (key === 'CANCEL' || key === 'CONFIRM') {
        this.mode = 'patrons';
      }
    }
  }

  update() {}

  _wrapText(text, maxChars = 22) {
    const lines = [];
    for (let i = 0; i < text.length; i += maxChars) {
      lines.push(text.slice(i, i + maxChars));
    }
    return lines;
  }

  render(ctx, t) {
    const state = this.app.gameState;
    if (!state) return;

    drawTavernInterior(ctx, t);

    drawSfcWindow(ctx, 10, 8, 340, 32, { fillTop: '#331524', fillBot: '#170810', highlight: true, alpha: 0.9 });
    drawPixelText(ctx, '暗影酒場（魔族酒館）', 20, 17, { size: 13, color: '#ffe570' });
    drawPixelText(ctx, `${state.gold}G｜隊${state.party.length}/3 寄${state.tavernRoster.length}/10`, 340, 17, {
      size: 12,
      color: '#9cebff',
      align: 'right',
      bold: false,
    });

    if (this.mode === 'menu') {
      // 上半留白 y=44..284 完整展示 SFC 老惡魔酒保與 3 位喝酒魔族路人！
      drawSfcWindow(ctx, 10, 290, 340, 178, { alpha: 0.92 });
      TAVERN_MENU.forEach((item, idx) => {
        const y = 307 + idx * 38;
        const sel = idx === this.menuCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 5, 324, 28);
          drawPixelText(ctx, '▶', 22, y, { size: 14, color: '#ffe159' });
        }
        drawPixelText(ctx, item.label, 42, y, { size: 14, color: sel ? '#fff2a6' : '#e6ecff', bold: sel });
      });
    } else if (this.mode === 'recruit') {
      // 候選人清單（中段）＋ SFC 超大 104×104 立繪預覽卡（下段）
      drawSfcWindow(ctx, 10, 152, 340, 184, { alpha: 0.93 });
      const total = this.candidates.length + 1;
      for (let i = 0; i < total; i++) {
        const y = 166 + i * 32;
        const sel = i === this.recruitCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 4, 324, 26);
          drawPixelText(ctx, '▶', 22, y, { size: 14, color: '#ffe159' });
        }
        if (i === this.candidates.length) {
          drawPixelText(ctx, '↻ 重新隨機召集候選名單（免費）', 42, y, {
            size: 13,
            color: sel ? '#9cf5ff' : '#7ec2e0',
            bold: sel,
          });
        } else {
          const c = this.candidates[i];
          const job = PLAYER_JOB_MAP[c.jobId];
          drawPixelText(ctx, `${c.name} [${job?.name}] Lv.${c.level}`, 42, y, {
            size: 13,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
          drawPixelText(ctx, `${c.recruitCost}G`, 336, y, {
            size: 13,
            color: state.gold >= c.recruitCost ? '#ffe375' : '#ff7b89',
            align: 'right',
            bold: false,
          });
        }
      }

      // 下方 SFC 104×104 精緻大立繪與屬性卡
      drawSfcWindow(ctx, 10, 344, 340, 162, { fillTop: '#1c122e', fillBot: '#0b0714', alpha: 0.95 });
      const cand = this.candidates[this.recruitCursor];
      if (cand) {
        const job = PLAYER_JOB_MAP[cand.jobId];
        drawDemonPortrait(ctx, cand.jobId, 22, 362, 104, { highlight: true });
        drawPixelText(ctx, `${cand.name}`, 138, 358, { size: 16, color: '#ffe675' });
        drawPixelText(ctx, `${job?.name}（T${job?.tier} 魔族同伴）`, 138, 381, { size: 12, color: '#9cebff', bold: false });
        const b = cand.baseStats;
        drawPixelText(ctx, `HP ${b.maxHp}   MP ${b.maxMp}`, 138, 405, { size: 12, color: '#8effb2', bold: false });
        drawPixelText(ctx, `STR ${b.str}  VIT ${b.vit}  INT ${b.int}`, 138, 427, { size: 12, color: '#d4e4ff', bold: false });
        drawPixelText(ctx, `MND ${b.mnd}  AGI ${b.agi}  LUK ${b.luk}`, 138, 447, { size: 12, color: '#d4e4ff', bold: false });
        drawPixelText(ctx, `A 招募(${cand.recruitCost}G) ｜ B 返回`, 138, 474, { size: 12, color: '#ffe675', bold: false });
      } else {
        drawPixelText(ctx, '按「A 確定」刷新一批新的隨機魔族同伴！', SCREEN_W / 2, 414, {
          size: 14,
          color: '#9cf5ff',
          align: 'center',
          bold: false,
        });
      }
    } else if (this.mode === 'roster' || this.mode === 'roster_action' || this.mode === 'confirm_delete') {
      const list = this._allRosterList(state);
      const winSize = 6;
      const start = Math.max(0, Math.min(this.rosterCursor - 2, Math.max(0, list.length - winSize)));
      drawSfcWindow(ctx, 10, 148, 340, 210, { alpha: 0.93 });
      for (let i = 0; i < winSize; i++) {
        const idx = start + i;
        if (idx >= list.length) break;
        const entry = list[idx];
        const y = 162 + i * 31;
        const sel = idx === this.rosterCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 4, 324, 25);
          drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
        }
        const tag = entry.location === 'party' ? '現役' : '寄存';
        const job = PLAYER_JOB_MAP[entry.member.jobId];
        drawPixelText(ctx, `[${tag}] ${entry.member.name}・${job?.name} Lv.${entry.member.level}`, 40, y, {
          size: 13,
          color: sel ? '#fff2a6' : entry.location === 'party' ? '#b8f5c8' : '#c5cde6',
          bold: sel,
        });
      }

      // 下方選中同伴 96×96 SFC 立繪預覽
      const cur = list[this.rosterCursor];
      drawSfcWindow(ctx, 10, 366, 340, 140, { fillTop: '#16142e', fillBot: '#090817', alpha: 0.95 });
      if (cur) {
        drawDemonPortrait(ctx, cur.member.jobId, 22, 384, 96, { highlight: cur.member.isProtagonist });
        const job = PLAYER_JOB_MAP[cur.member.jobId];
        drawPixelText(ctx, `${cur.member.name}`, 130, 382, { size: 16, color: '#ffe675' });
        drawPixelText(ctx, `職業：${job?.name}  Lv.${cur.member.level}`, 130, 408, { size: 13, color: '#9cebff', bold: false });
        drawPixelText(
          ctx,
          cur.member.isProtagonist ? '主角固定出戰（不可離隊或刪除）' : '按 A 切換出戰／寄存，或除名',
          130,
          436,
          { size: 12, color: '#cde4ff', bold: false }
        );
        drawPixelText(
          ctx,
          `已 ★MASTER：${(cur.member.masteredJobs || []).length} 職`,
          130,
          462,
          { size: 12, color: '#a8d4ff', bold: false }
        );
      }

      if (this.mode === 'roster_action' && cur) {
        drawSfcWindow(ctx, 52, 206, 256, 114, { highlight: true, alpha: 0.97 });
        drawPixelText(ctx, `操作：${cur.member.name}`, SCREEN_W / 2, 220, {
          size: 14,
          color: '#ffe675',
          align: 'center',
        });
        const act0 = cur.location === 'party' ? '轉為酒館寄存' : '編入現役隊伍';
        const acts = [act0, '永久刪除（釋出名額）'];
        acts.forEach((lbl, idx) => {
          const y = 252 + idx * 30;
          const s = idx === this.rosterActionCursor;
          if (s) drawPixelText(ctx, '▶', 68, y, { size: 14, color: '#ffe159' });
          drawPixelText(ctx, lbl, 90, y, { size: 14, color: idx === 1 ? '#ff8b9c' : '#f0f5ff', bold: s });
        });
      }

      if (this.mode === 'confirm_delete' && cur) {
        ctx.fillStyle = 'rgba(5, 5, 12, 0.74)';
        ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
        drawSfcWindow(ctx, 26, 198, 308, 140, { fillTop: '#38121e', fillBot: '#1c080f', highlight: true, alpha: 0.97 });
        drawPixelText(ctx, `確定永久刪除「${cur.member.name}」？`, SCREEN_W / 2, 216, {
          size: 15,
          color: '#ff96a8',
          align: 'center',
        });
        drawPixelText(ctx, '刪除後無法復原！', SCREEN_W / 2, 246, {
          size: 13,
          color: '#f2f5ff',
          align: 'center',
          bold: false,
        });
        ['確認刪除', '取消返回'].forEach((lbl, idx) => {
          const bx = idx === 0 ? 44 : 192;
          const s = idx === this.deleteConfirmCursor;
          drawSfcWindow(ctx, bx, 282, 124, 38, { highlight: s });
          drawPixelText(ctx, lbl, bx + 62, 293, {
            size: 14,
            color: s ? '#ffe675' : '#b7c2e2',
            align: 'center',
          });
        });
      }
    } else if (this.mode === 'patrons' || this.mode === 'patron_talk') {
      drawSfcWindow(ctx, 10, 206, 340, 128, { alpha: 0.92 });
      TAVERN_PATRONS.forEach((p, idx) => {
        const y = 222 + idx * 36;
        const sel = idx === this.patronCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 5, 324, 28);
          drawPixelText(ctx, '▶', 22, y, { size: 14, color: '#ffe159' });
        }
        drawPixelText(ctx, `${p.name}（${p.role}）`, 42, y, {
          size: 14,
          color: sel ? '#fff2a6' : '#e6ecff',
          bold: sel,
        });
      });

      if (this.mode === 'patron_talk') {
        const patron = TAVERN_PATRONS[this.patronCursor];
        const speech =
          state.cycle > 1
            ? patron.ngPlus
            : patron.dialoguesByStage[state.unlockedStage] || patron.dialoguesByStage[1];
        drawSfcWindow(ctx, 10, 342, 340, 164, { fillTop: '#241436', fillBot: '#10081c', highlight: true, alpha: 0.96 });
        drawPixelText(ctx, `${patron.name} 舉起魔藥杯說：`, 22, 356, { size: 14, color: '#ffe675' });
        const lines = this._wrapText(speech, 22);
        lines.slice(0, 4).forEach((ln, i) => {
          drawPixelText(ctx, ln, 22, 384 + i * 24, { size: 13, color: '#f2f6ff', bold: false });
        });
        drawPixelText(ctx, 'A／B 結束交談', 336, 482, { size: 12, color: '#9ed8ff', align: 'right', bold: false });
      }
    }

    drawSfcWindow(ctx, 10, 514, 340, 36, { fillTop: '#1a0e21', fillBot: '#0b060f', alpha: 0.92 });
    drawPixelText(ctx, this.msg.slice(0, 26), SCREEN_W / 2, 524, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }
}
