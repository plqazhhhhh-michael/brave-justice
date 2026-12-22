// 2.4 暗黑聖堂（360×560 滿版 SFC 魔族教會 5 大功能）：紀錄冒險、復活同伴、治療解異常、轉職（附 104×104 目標職業大立繪預覽）、獨立 2 格自選繼承技能

import { SCREEN_W, drawSfcWindow, drawPixelText } from '../core/sfcDraw.js';
import { drawChurchInterior, drawDemonPortrait } from '../core/portraits.js';
import { writeSave } from '../core/save.js';
import {
  calcMemberStats,
  getJobChangeOptions,
  checkProtagonistReincarnation,
  performProtagonistReincarnation,
  applyJobChange,
  getMasteredSkillPool,
} from '../core/partyLogic.js';
import { PLAYER_JOB_MAP } from '../data/allies.js';

const CHURCH_MENU = [
  { id: 'save', label: '1. 紀錄冒險（共用存檔：暗黑聖堂）' },
  { id: 'revive', label: '2. 復活同伴（魔火喚魂儀式）' },
  { id: 'cure', label: '3. 治療與解除異常（毒/麻/石/盲）' },
  { id: 'job_change', label: '4. 轉職（含隱藏上級與主角轉生）' },
  { id: 'inherit_skills', label: '5. 選擇繼承技能（自選 2 招）' },
  { id: 'leave', label: '離開暗黑聖堂' },
];

export class ChurchScene {
  constructor(app) {
    this.app = app;
    this.mode = 'menu'; // 'menu' | 'pick_member_job' | 'job_list' | 'pick_member_skill' | 'skill_slot' | 'skill_pick'
    this.menuCursor = 0;
    this.memberCursor = 0;
    this.jobCursor = 0;
    this.slotCursor = 0;
    this.skillCursor = 0;
    this.msg = '魔族大祭司：「願魔神庇佑你的復仇之路。」';
  }

  onEnter() {
    this.mode = 'menu';
    this.menuCursor = 0;
    this.msg = '魔族大祭司：「需要紀錄、治癒、轉職還是繼承技能？」';
  }

  _buildJobRows(member) {
    const rows = [];
    const reinc = checkProtagonistReincarnation(member);
    if (member.isProtagonist) {
      rows.push({
        kind: 'reincarnate',
        eligible: reinc.eligible,
        already: reinc.already,
        path: reinc.path,
        label: reinc.already
          ? `★ 已轉生（${reinc.path === 'physical' ? '物理' : '魔法'}線 +20%）`
          : reinc.eligible
          ? '★ 執行主角轉生（歸Lv.1 永久+20%）'
          : '🔒 主角轉生（需先修滿物理或魔法上級）',
      });
    }
    for (const opt of getJobChangeOptions(member)) {
      rows.push({ kind: 'job', ...opt });
    }
    return rows;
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
        this.menuCursor = (this.menuCursor + CHURCH_MENU.length - 1) % CHURCH_MENU.length;
      } else if (key === 'DOWN') {
        this.menuCursor = (this.menuCursor + 1) % CHURCH_MENU.length;
      } else if (key === 'CONFIRM') {
        const id = CHURCH_MENU[this.menuCursor].id;
        if (id === 'leave') {
          this.app.setScene('town');
        } else if (id === 'save') {
          const res = writeSave(state, { type: 'church', stageId: state.unlockedStage, floor: 1 });
          this.app.refreshSavePreview();
          this.msg = res.ok ? '已於暗黑聖堂完成存檔！（與迷宮樓梯共用）' : `存檔失敗：${res.error}`;
        } else if (id === 'revive') {
          const fallen = state.party.filter((m) => m.hp <= 0);
          if (fallen.length === 0) {
            this.msg = '隊伍中沒有陣亡的同伴！';
            return;
          }
          const fee = fallen.length * 40;
          if (state.gold < fee) {
            this.msg = `魔火祭儀需要 ${fee}G（目前 ${state.gold}G）`;
            return;
          }
          state.gold -= fee;
          fallen.forEach((m) => {
            const st = calcMemberStats(m);
            m.hp = Math.max(1, Math.floor(st.maxHp * 0.5));
            m.ailments = [];
          });
          this.msg = `已花費 ${fee}G 復活 ${fallen.length} 位魔族同伴！`;
        } else if (id === 'cure') {
          let curedCount = 0;
          state.party.forEach((m) => {
            if (m.hp <= 0) return;
            const st = calcMemberStats(m);
            if (m.hp < st.maxHp || m.mp < st.maxMp || (m.ailments && m.ailments.length > 0)) {
              m.hp = st.maxHp;
              m.mp = st.maxMp;
              m.ailments = [];
              curedCount++;
            }
          });
          this.msg =
            curedCount > 0
              ? '暗黑祝福降臨！全員 HP/MP 恢復並清除毒/麻/石/盲！'
              : '所有存活隊員皆已精力充沛、毫無異常！';
        } else if (id === 'job_change') {
          this.memberCursor = 0;
          this.mode = 'pick_member_job';
          this.msg = '選擇要進行轉職／轉生的隊員';
        } else if (id === 'inherit_skills') {
          this.memberCursor = 0;
          this.mode = 'pick_member_skill';
          this.msg = '選擇要調整「2 格自選繼承技能」的隊員';
        }
      }
      return;
    }

    if (this.mode === 'pick_member_job' || this.mode === 'pick_member_skill') {
      if (key === 'CANCEL') {
        this.mode = 'menu';
        return;
      }
      const len = state.party.length;
      if (key === 'UP' || key === 'LEFT') {
        this.memberCursor = (this.memberCursor + len - 1) % len;
      } else if (key === 'DOWN' || key === 'RIGHT') {
        this.memberCursor = (this.memberCursor + 1) % len;
      } else if (key === 'CONFIRM') {
        if (this.mode === 'pick_member_job') {
          this.jobCursor = 0;
          this.mode = 'job_list';
          this.msg = '▲▼預覽職業立繪與條件  A轉職  B返回';
        } else {
          this.slotCursor = 0;
          this.mode = 'skill_slot';
          this.msg = '▲▼選擇繼承格  A設定技能  B返回';
        }
      }
      return;
    }

    if (this.mode === 'job_list') {
      const member = state.party[this.memberCursor] || state.party[0];
      const rows = this._buildJobRows(member);
      if (key === 'CANCEL') {
        this.mode = 'pick_member_job';
        return;
      }
      if (key === 'UP') {
        this.jobCursor = (this.jobCursor + rows.length - 1) % rows.length;
      } else if (key === 'DOWN') {
        this.jobCursor = (this.jobCursor + 1) % rows.length;
      } else if (key === 'CONFIRM') {
        const row = rows[this.jobCursor];
        if (!row) return;
        if (row.kind === 'reincarnate') {
          if (row.already) {
            this.msg = '主角已完成轉生！請修滿另一條上級線以覺醒「魔界之主」';
            return;
          }
          if (!row.eligible) {
            this.msg = '尚未達成轉生條件！需先 MASTER 破壞魔神或虛空大賢魔';
            return;
          }
          performProtagonistReincarnation(member);
          this.msg = '★轉生成功！回歸 Lv.1 魔王後裔，全能力永久 +20%！';
          return;
        }
        if (row.isCurrent) {
          this.msg = `${member.name} 目前已經是「${row.job.name}」！`;
          return;
        }
        if (!row.unlocked) {
          this.msg = row.reason || '尚未達成轉職前置條件！';
          return;
        }
        const removed = applyJobChange(state, member, row.job.id);
        this.msg =
          removed.length > 0
            ? `${member.name} 轉職為「${row.job.name}」！（自動卸下 ${removed.join('、')}）`
            : `${member.name} 成功轉職為「${row.job.name}」！`;
      }
      return;
    }

    if (this.mode === 'skill_slot') {
      if (key === 'CANCEL') {
        this.mode = 'pick_member_skill';
        return;
      }
      if (key === 'UP' || key === 'DOWN') {
        this.slotCursor = this.slotCursor === 0 ? 1 : 0;
      } else if (key === 'CONFIRM') {
        this.skillCursor = 0;
        this.mode = 'skill_pick';
      }
      return;
    }

    if (this.mode === 'skill_pick') {
      const member = state.party[this.memberCursor] || state.party[0];
      const pool = getMasteredSkillPool(member);
      const total = pool.length + 1;
      if (key === 'CANCEL') {
        this.mode = 'skill_slot';
        return;
      }
      if (key === 'UP') {
        this.skillCursor = (this.skillCursor + total - 1) % total;
      } else if (key === 'DOWN') {
        this.skillCursor = (this.skillCursor + 1) % total;
      } else if (key === 'CONFIRM') {
        if (!member.inheritedSkills) member.inheritedSkills = [null, null];
        if (this.skillCursor === 0) {
          member.inheritedSkills[this.slotCursor] = null;
          this.msg = `已清空繼承格 ${this.slotCursor + 1}`;
          this.mode = 'skill_slot';
          return;
        }
        const chosen = pool[this.skillCursor - 1];
        const otherSlot = this.slotCursor === 0 ? 1 : 0;
        if (member.inheritedSkills[otherSlot] === chosen.id) {
          this.msg = `「${chosen.name}」已經裝在另一格了！`;
          return;
        }
        member.inheritedSkills[this.slotCursor] = chosen.id;
        this.msg = `繼承格 ${this.slotCursor + 1} 已裝備「${chosen.name}」！`;
        this.mode = 'skill_slot';
      }
    }
  }

  update() {}

  _findSkillName(skillId) {
    if (!skillId) return '（空槽）';
    for (const j of Object.values(PLAYER_JOB_MAP)) {
      const found = j.skills.find((s) => s.id === skillId);
      if (found) return `${found.name} [${j.name}]`;
    }
    return skillId;
  }

  render(ctx, t) {
    const state = this.app.gameState;
    if (!state) return;

    drawChurchInterior(ctx, t);

    drawSfcWindow(ctx, 10, 8, 340, 32, { fillTop: '#1f123d', fillBot: '#0f0821', highlight: true, alpha: 0.9 });
    drawPixelText(ctx, '暗黑聖堂（魔族教會）', 20, 17, { size: 13, color: '#ffe570' });
    drawPixelText(ctx, `${state.gold}G`, 340, 17, { size: 13, color: '#9ee8ff', align: 'right' });

    if (this.mode === 'menu') {
      // 上半留白 y=44..242 完整欣賞 SFC 哥德魔族大教堂與大祭司！
      drawSfcWindow(ctx, 10, 248, 340, 250, { alpha: 0.92 });
      CHURCH_MENU.forEach((item, idx) => {
        const y = 264 + idx * 38;
        const sel = idx === this.menuCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 5, 324, 28);
          drawPixelText(ctx, '▶', 22, y, { size: 14, color: '#ffe159' });
        }
        drawPixelText(ctx, item.label, 42, y, {
          size: 14,
          color: sel ? '#fff2a6' : item.id === 'inherit_skills' ? '#9cf5ff' : '#e6ecff',
          bold: sel,
        });
      });
    } else if (this.mode === 'pick_member_job' || this.mode === 'pick_member_skill') {
      const title = this.mode === 'pick_member_job' ? '選擇要轉職／轉生的角色' : '選擇要設定「繼承技能」的角色';
      drawSfcWindow(ctx, 10, 180, 340, 324, { alpha: 0.94 });
      drawPixelText(ctx, title, 22, 194, { size: 14, color: '#ffe675' });
      state.party.forEach((m, idx) => {
        const y = 224 + idx * 90;
        const sel = idx === this.memberCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 4, 324, 80);
        }
        drawDemonPortrait(ctx, m.jobId, 24, y + 2, 68, { highlight: sel });
        const job = PLAYER_JOB_MAP[m.jobId];
        drawPixelText(ctx, `${sel ? '▶ ' : ''}${m.name}  Lv.${m.level}`, 104, y + 6, {
          size: 15,
          color: sel ? '#fff2a6' : '#e6ecff',
          bold: sel,
        });
        drawPixelText(ctx, `現職：${job?.name}`, 104, y + 30, {
          size: 13,
          color: '#9ee8ff',
          bold: false,
        });
        drawPixelText(ctx, `已 ★MASTER：${(m.masteredJobs || []).length} 職`, 104, y + 52, {
          size: 12,
          color: '#c4d6f8',
          bold: false,
        });
      });
    } else if (this.mode === 'job_list') {
      const member = state.party[this.memberCursor] || state.party[0];
      const rows = this._buildJobRows(member);
      const winSize = 6;
      const start = Math.max(0, Math.min(this.jobCursor - 2, Math.max(0, rows.length - winSize)));

      drawSfcWindow(ctx, 10, 146, 340, 198, { alpha: 0.93 });
      for (let i = 0; i < winSize; i++) {
        const idx = start + i;
        if (idx >= rows.length) break;
        const r = rows[idx];
        const y = 160 + i * 30;
        const sel = idx === this.jobCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 4, 324, 24);
          drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
        }
        if (r.kind === 'reincarnate') {
          drawPixelText(ctx, r.label.slice(0, 22), 40, y, {
            size: 13,
            color: r.eligible ? '#ff9ee8' : r.already ? '#8effb2' : '#7b829e',
            bold: sel,
          });
        } else {
          const badge = r.isCurrent ? '現職' : r.isMastered ? '★滿' : r.unlocked ? '可轉' : '🔒';
          const hid = r.job.hidden ? '★' : '';
          drawPixelText(ctx, `[${badge}] ${hid}${r.job.name} (${r.job.skills.length}技)`, 40, y, {
            size: 13,
            color: !r.unlocked ? '#666e8a' : sel ? '#fff2a6' : r.job.hidden ? '#ffd480' : '#e6ecff',
            bold: sel,
          });
        }
      }

      // 下方詳情與 104×104 目標職業大立繪預覽
      const curRow = rows[this.jobCursor];
      drawSfcWindow(ctx, 10, 352, 340, 154, { fillTop: '#16112e', fillBot: '#090717', alpha: 0.95 });
      if (curRow?.kind === 'job') {
        drawDemonPortrait(ctx, curRow.job.id, 22, 376, 104, { highlight: curRow.job.hidden || curRow.unlocked });
        drawPixelText(ctx, `${curRow.job.name}`, 138, 368, { size: 16, color: '#ffe675' });
        drawPixelText(ctx, curRow.job.hidden ? '★ 隱藏究極／複合上級' : `T${curRow.job.tier} 魔族職業`, 138, 392, {
          size: 12,
          color: '#ffd480',
          bold: false,
        });
        drawPixelText(
          ctx,
          curRow.unlocked ? '按「A 確定」立即轉職！' : curRow.reason.slice(0, 18),
          138,
          416,
          { size: 12, color: curRow.unlocked ? '#8effb2' : '#ff9ca8', bold: false }
        );
        const sk1 = curRow.job.skills.slice(0, 2).map((s) => s.name).join('・');
        const sk2 = curRow.job.skills.slice(2, 4).map((s) => s.name).join('・');
        drawPixelText(ctx, `技：${sk1}`, 138, 444, { size: 12, color: '#c4d8ff', bold: false });
        if (sk2) drawPixelText(ctx, `　　${sk2}`, 138, 466, { size: 12, color: '#c4d8ff', bold: false });
      } else if (curRow?.kind === 'reincarnate') {
        drawDemonPortrait(ctx, 'lord_of_demon_realm', 22, 376, 104, { highlight: true });
        drawPixelText(ctx, '主角專屬轉生機制', 138, 372, { size: 15, color: '#ff9ee8' });
        drawPixelText(ctx, '重回 Lv.1 魔王後裔', 138, 400, { size: 13, color: '#e6ecff', bold: false });
        drawPixelText(ctx, '全能力永久 +20%！', 138, 424, { size: 13, color: '#8effb2', bold: false });
        drawPixelText(ctx, '修滿雙線覺醒「魔界之主」', 138, 452, { size: 12, color: '#ffe675', bold: false });
      }
    } else if (this.mode === 'skill_slot') {
      const member = state.party[this.memberCursor] || state.party[0];
      const pool = getMasteredSkillPool(member);
      drawSfcWindow(ctx, 10, 206, 340, 240, { alpha: 0.94 });
      drawPixelText(ctx, `${member.name} 的自選繼承技能（上限 2 格）`, 22, 222, { size: 14, color: '#ffe675' });
      drawPixelText(ctx, `可用 ★MASTER 技能池：共 ${pool.length} 招`, 22, 250, { size: 13, color: '#9ee8ff', bold: false });

      [0, 1].forEach((slotIdx) => {
        const y = 290 + slotIdx * 52;
        const sel = slotIdx === this.slotCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 6, 324, 38);
          drawPixelText(ctx, '▶', 22, y + 4, { size: 14, color: '#ffe159' });
        }
        const skName = this._findSkillName(member.inheritedSkills?.[slotIdx]);
        drawPixelText(ctx, `繼承格 ${slotIdx + 1}：${skName}`, 44, y + 4, {
          size: 13,
          color: sel ? '#fff2a6' : '#e6ecff',
          bold: sel,
        });
      });

      drawPixelText(ctx, '按 A 挑選／更換技能（任何時候皆可自由重選）', 22, 406, {
        size: 12,
        color: '#b8c8e8',
        bold: false,
      });
    } else if (this.mode === 'skill_pick') {
      const member = state.party[this.memberCursor] || state.party[0];
      const pool = getMasteredSkillPool(member);
      const total = pool.length + 1;
      const winSize = 6;
      const start = Math.max(0, Math.min(this.skillCursor - 2, Math.max(0, total - winSize)));

      drawSfcWindow(ctx, 10, 152, 340, 202, { alpha: 0.93 });
      for (let i = 0; i < winSize; i++) {
        const idx = start + i;
        if (idx >= total) break;
        const y = 166 + i * 30;
        const sel = idx === this.skillCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 4, 324, 24);
          drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
        }
        if (idx === 0) {
          drawPixelText(ctx, '（清空此繼承技能格）', 40, y, { size: 13, color: sel ? '#ffb0bc' : '#9aa6c7', bold: sel });
        } else {
          const sk = pool[idx - 1];
          drawPixelText(ctx, `${sk.name} (MP${sk.mp || 0}) [${sk.fromJobName}]`, 40, y, {
            size: 13,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
        }
      }

      drawSfcWindow(ctx, 10, 362, 340, 140, { fillTop: '#16112e', fillBot: '#090717', alpha: 0.95 });
      if (pool.length === 0) {
        drawPixelText(ctx, '尚無已 ★MASTER 的職業技能！', 22, 386, { size: 14, color: '#ff9ca8' });
        drawPixelText(ctx, '將任一職業練滿 JP 即可永久解鎖該職技能池', 22, 418, { size: 12, color: '#c4d6f5', bold: false });
      } else if (this.skillCursor > 0) {
        const sk = pool[this.skillCursor - 1];
        drawPixelText(ctx, `來源職業：${sk.fromJobName}（已 ★MASTER）`, 22, 384, { size: 14, color: '#ffe675' });
        drawPixelText(ctx, `消耗 MP：${sk.mp || 0}  ｜  類型：${sk.type}`, 22, 416, {
          size: 13,
          color: '#9ee8ff',
          bold: false,
        });
        drawPixelText(ctx, `按「A 確定」裝入繼承格 ${this.slotCursor + 1}`, 22, 448, {
          size: 13,
          color: '#8effb2',
          bold: false,
        });
      }
    }

    drawSfcWindow(ctx, 10, 514, 340, 36, { fillTop: '#160e26', fillBot: '#090612', alpha: 0.92 });
    drawPixelText(ctx, this.msg.slice(0, 26), SCREEN_W / 2, 524, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }
}
