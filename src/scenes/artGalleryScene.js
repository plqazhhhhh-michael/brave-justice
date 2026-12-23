// 美術設定集（Art Gallery）：純玩家向立繪與世界場景鑑賞模式（支援 ◀▶ 切換分類、▲▼ 挑選立繪、A 放大欣賞、B 返回標題與觸控點選）

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawDitherBand } from '../core/sfcDraw.js';
import { getAsset, drawCoverImage, drawContainImage } from '../core/assets.js';
import { PROTAGONIST_JOBS, ALLY_JOBS } from '../data/allies.js';
import { ENEMY_JOBS, FINAL_BOSSES } from '../data/enemies.js';
import { STAGES } from '../data/stages.js';

const GALLERY_GROUPS = [
  { id: 'demons', label: '魔族立繪' },
  { id: 'enemies', label: '人類敵職' },
  { id: 'bosses', label: '關卡魔王' },
  { id: 'scenes', label: '世界場景' },
];

function getAllyGroupSubtitle(job, isProtagonist) {
  if (isProtagonist) {
    if (job.id === 'lord_of_demon_realm') return '主角隱藏究極職業・魔界真主';
    if (job.tier === 1) return '主角初始職業・魔王血脈';
    return job.path === 'physical' ? `主角物理系 T${job.tier} 轉職` : `主角魔法系 T${job.tier} 轉職`;
  }
  if (job.hidden) return '複合型隱藏上級魔族職業';
  const tierNames = { 1: '下級魔族同伴', 2: '中級魔族同伴', 3: '上級魔族同伴' };
  const catNames = { physical: '物理系', magic: '魔法系', support: '輔助系' };
  return `${tierNames[job.tier] || '魔族同伴'}・${catNames[job.category] || ''}`;
}

export class ArtGalleryScene {
  constructor(app) {
    this.app = app;
    this.groupIndex = 0;
    this.cursors = [0, 0, 0, 0];
    this.zoomMode = false;

    this.groups = this._buildGroups();
  }

  _buildGroups() {
    // 1. 我方 27 種魔族職業精緻立繪
    const demons = [
      ...PROTAGONIST_JOBS.map((j) => ({
        title: j.name,
        subtitle: getAllyGroupSubtitle(j, true),
        tag: j.id === 'lord_of_demon_realm' ? '究極' : '主角',
        assetKey: `portrait:${j.id}`,
        fit: 'cover',
        highlight: j.id === 'lord_of_demon_realm',
      })),
      ...ALLY_JOBS.map((j) => ({
        title: j.name,
        subtitle: getAllyGroupSubtitle(j, false),
        tag: j.hidden ? '★隱藏' : `T${j.tier}`,
        assetKey: `portrait:${j.id}`,
        fit: 'cover',
        highlight: Boolean(j.hidden),
      })),
    ];

    // 2. 敵方 28 種人類職業正面立繪
    const tierLabel = { 1: '下級', 2: '中級', 3: '上級' };
    const enemies = ENEMY_JOBS.map((e) => ({
      title: e.name,
      subtitle: `${tierLabel[e.tier] || ''}人類冒險者・${e.role}`,
      tag: `T${e.tier}`,
      assetKey: `enemy:${e.id}`,
      fit: 'contain',
      highlight: e.tier === 3,
    }));

    // 3. 7 位大型固定人類 Boss 立繪（含雙最終勇者）
    const bosses = [
      ...STAGES.slice(0, 5).map((s) => ({
        title: s.boss.name,
        subtitle: `第 ${s.id} 大關「${s.name}」・${s.boss.title}`,
        tag: `第${s.id}關`,
        assetKey: `boss:${s.boss.id}`,
        fit: 'contain',
        highlight: false,
      })),
      {
        title: FINAL_BOSSES.legendary_hero.name,
        subtitle: `第 6 大關「王都」・${FINAL_BOSSES.legendary_hero.title}`,
        tag: '最終',
        assetKey: `boss:${FINAL_BOSSES.legendary_hero.id}`,
        fit: 'contain',
        highlight: true,
      },
      {
        title: FINAL_BOSSES.first_hero.name,
        subtitle: `第 6 大關隱藏真戰・${FINAL_BOSSES.first_hero.title}`,
        tag: '★真王',
        assetKey: `boss:${FINAL_BOSSES.first_hero.id}`,
        fit: 'contain',
        highlight: true,
      },
    ];

    // 4. 魔族城鎮與六大關 Boss 房世界場景
    const scenes = [
      {
        title: '宿命的魔王夜空',
        subtitle: '主視覺標題插畫・魔界斷塔與遠方王都',
        tag: '主視覺',
        assetKey: 'title_bg_demon',
        fit: 'cover',
        highlight: true,
      },
      {
        title: '魔族據點全景',
        subtitle: '魔王城下町・三大魔族建築與進軍傳送門',
        tag: '城鎮',
        assetKey: 'town_hub',
        fit: 'cover',
        highlight: false,
      },
      {
        title: '暗影酒場（酒館）',
        subtitle: '老惡魔酒保與常駐喝酒說書的魔族旅人',
        tag: '建築',
        assetKey: 'tavern_interior',
        fit: 'cover',
        highlight: false,
      },
      {
        title: '魔鍛黑市（裝備店）',
        subtitle: '紫紅魔焰熔爐與戰利品陳列鐵匠鋪',
        tag: '建築',
        assetKey: 'shop_interior',
        fit: 'cover',
        highlight: false,
      },
      {
        title: '暗黑聖堂（教會）',
        subtitle: '魔神石像祭壇、彩繪玻璃與轉職聖殿',
        tag: '建築',
        assetKey: 'church_interior',
        fit: 'cover',
        highlight: false,
      },
      ...STAGES.map((s) => ({
        title: `${s.name}・魔王決戰間`,
        subtitle: `第 ${s.id} 大關固定 Boss 專屬場景`,
        tag: `第${s.id}關`,
        assetKey: `boss_room:${s.id}`,
        fit: 'cover',
        highlight: s.id === 6,
      })),
    ];

    return [demons, enemies, bosses, scenes];
  }

  onEnter() {
    this.zoomMode = false;
  }

  _currentItems() {
    return this.groups[this.groupIndex] || [];
  }

  _stepItem(delta) {
    const items = this._currentItems();
    if (!items.length) return;
    const cur = this.cursors[this.groupIndex];
    this.cursors[this.groupIndex] = (cur + delta + items.length) % items.length;
  }

  handleCommand(key) {
    if (this.zoomMode) {
      if (key === 'CANCEL' || key === 'CONFIRM') {
        this.zoomMode = false;
      } else if (key === 'LEFT' || key === 'UP') {
        this._stepItem(-1);
      } else if (key === 'RIGHT' || key === 'DOWN') {
        this._stepItem(1);
      }
      return;
    }

    if (key === 'CANCEL') {
      this.app.setScene('title');
      return;
    }
    if (key === 'LEFT') {
      this.groupIndex = (this.groupIndex + GALLERY_GROUPS.length - 1) % GALLERY_GROUPS.length;
      return;
    }
    if (key === 'RIGHT') {
      this.groupIndex = (this.groupIndex + 1) % GALLERY_GROUPS.length;
      return;
    }
    if (key === 'UP') {
      this._stepItem(-1);
      return;
    }
    if (key === 'DOWN') {
      this._stepItem(1);
      return;
    }
    if (key === 'CONFIRM') {
      this.zoomMode = true;
    }
  }

  // 支援在手機畫面上直接點選分類分頁、放大立繪或點清單切換
  handleCanvasTap(lx, ly) {
    if (this.zoomMode) {
      if (lx < 90 && ly > 70 && ly < 470) {
        this._stepItem(-1);
      } else if (lx > SCREEN_W - 90 && ly > 70 && ly < 470) {
        this._stepItem(1);
      } else {
        this.zoomMode = false;
      }
      return;
    }

    // 點選頂部 4 組分類標籤（y: 44..74）
    if (ly >= 44 && ly <= 74 && lx >= 8 && lx <= SCREEN_W - 8) {
      const idx = Math.floor(((lx - 8) / (SCREEN_W - 16)) * GALLERY_GROUPS.length);
      if (idx >= 0 && idx < GALLERY_GROUPS.length) {
        this.groupIndex = idx;
      }
      return;
    }

    // 點選中央立繪主畫框（y: 80..330）
    if (ly >= 80 && ly <= 330) {
      if (lx < 58) {
        this._stepItem(-1);
      } else if (lx > SCREEN_W - 58) {
        this._stepItem(1);
      } else {
        this.zoomMode = true;
      }
      return;
    }

    // 點選下方清單項目（y: 344..512，共 5 列每列 32px）
    if (ly >= 344 && ly <= 512) {
      const items = this._currentItems();
      const cur = this.cursors[this.groupIndex];
      const winSize = 5;
      const start = Math.max(0, Math.min(cur - 2, Math.max(0, items.length - winSize)));
      const rowIdx = Math.floor((ly - 346) / 32);
      const targetIdx = start + rowIdx;
      if (rowIdx >= 0 && rowIdx < winSize && targetIdx < items.length) {
        if (targetIdx === cur) {
          this.zoomMode = true;
        } else {
          this.cursors[this.groupIndex] = targetIdx;
        }
      }
    }
  }

  update() {}

  _drawArtworkFrame(ctx, entry, x, y, w, h, t) {
    ctx.save();
    // 典雅金銀像素外框
    ctx.fillStyle = '#05060d';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = entry.highlight ? '#ffe36e' : '#b7c7eb';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#120c24';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);

    // 內底優雅暗紫漸層襯底（讓透明去背人類敵職／Boss 立繪更立體）
    const bgGrad = ctx.createLinearGradient(x, y + 4, x, y + h - 4);
    bgGrad.addColorStop(0, entry.highlight ? '#2b1442' : '#181433');
    bgGrad.addColorStop(1, '#090714');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);

    const img = getAsset(entry.assetKey);
    const pad = entry.fit === 'contain' ? 8 : 4;
    if (img) {
      if (entry.fit === 'contain') {
        // 腳下柔和投影，營造展示台氛圍
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h - 18, w * 0.28, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        drawContainImage(ctx, img, x + pad, y + pad, w - pad * 2, h - pad * 2);
      } else {
        drawCoverImage(ctx, img, x + 4, y + 4, w - 8, h - 8, 0.35);
      }
    } else {
      drawDitherBand(ctx, x + 4, y + 4, w - 8, h - 8, '#1a1033', '#2a184a');
      drawPixelText(ctx, '讀取立繪中…', x + w / 2, y + h / 2 - 8, {
        size: 13,
        color: '#b8c4e8',
        align: 'center',
        bold: false,
      });
    }

    // 四角細緻金釘點裝飾
    const cornerCol = entry.highlight ? '#fff2a6' : '#dce6ff';
    ctx.fillStyle = cornerCol;
    ctx.fillRect(x + 4, y + 4, 4, 4);
    ctx.fillRect(x + w - 8, y + 4, 4, 4);
    ctx.fillRect(x + 4, y + h - 8, 4, 4);
    ctx.fillRect(x + w - 8, y + h - 8, 4, 4);

    // 輕微流光星點（僅稀有／重要角色）
    if (entry.highlight) {
      const alpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.6));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffe878';
      ctx.fillRect(x + 12, y + 12, 3, 3);
      ctx.fillRect(x + w - 16, y + 18, 2, 2);
    }
    ctx.restore();
  }

  _renderZoomOverlay(ctx, entry, curIdx, total, t) {
    ctx.fillStyle = 'rgba(5, 4, 14, 0.94)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 頂部索引列
    drawSfcWindow(ctx, 10, 10, 340, 34, { fillTop: '#24123b', fillBot: '#11081f', highlight: true });
    drawPixelText(ctx, `${GALLERY_GROUPS[this.groupIndex].label}・全幅鑑賞`, 22, 19, {
      size: 13,
      color: '#ffe675',
    });
    drawPixelText(ctx, `${String(curIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, 338, 19, {
      size: 13,
      color: '#9ee8ff',
      align: 'right',
    });

    // 超大主展示框
    const frameW = 328;
    const frameH = entry.assetKey.startsWith('portrait:') || entry.fit === 'contain' ? 328 : 374;
    const frameX = Math.round((SCREEN_W - frameW) / 2);
    const frameY = entry.assetKey.startsWith('portrait:') || entry.fit === 'contain' ? 62 : 52;
    this._drawArtworkFrame(ctx, entry, frameX, frameY, frameW, frameH, t);

    // 左右翻頁提示箭頭
    const pulse = Math.sin(t * 5) > 0 ? 2 : 0;
    drawPixelText(ctx, '◀', 8 + pulse, frameY + frameH / 2 - 10, { size: 16, color: '#ffe575' });
    drawPixelText(ctx, '▶', SCREEN_W - 8 - pulse, frameY + frameH / 2 - 10, {
      size: 16,
      color: '#ffe575',
      align: 'right',
    });

    // 下方典雅銘牌
    drawSfcWindow(ctx, 14, 442, 332, 74, { fillTop: '#16112e', fillBot: '#090717', highlight: entry.highlight });
    drawPixelText(ctx, entry.title, SCREEN_W / 2, 454, {
      size: 17,
      color: '#fff2a6',
      align: 'center',
    });
    drawPixelText(ctx, entry.subtitle, SCREEN_W / 2, 484, {
      size: 12,
      color: '#b8dcff',
      align: 'center',
      bold: false,
    });

    drawPixelText(ctx, '◀▶ 切換下一張  ｜  A／B 返回清單', SCREEN_W / 2, 530, {
      size: 12,
      color: '#a8b8df',
      align: 'center',
      bold: false,
    });
  }

  render(ctx, t) {
    // 典雅暗紫絲絨底紋
    drawDitherBand(ctx, 0, 0, SCREEN_W, 240, '#120b26', '#1b1138');
    drawDitherBand(ctx, 0, 240, SCREEN_W, SCREEN_H - 240, '#0d091c', '#070612');

    const items = this._currentItems();
    const cur = this.cursors[this.groupIndex] || 0;
    const entry = items[cur];
    if (!entry) return;

    if (this.zoomMode) {
      this._renderZoomOverlay(ctx, entry, cur, items.length, t);
      return;
    }

    // 頂部標題欄
    drawSfcWindow(ctx, 8, 8, 344, 30, { fillTop: '#26123d', fillBot: '#130921', highlight: true });
    drawPixelText(ctx, '美術設定集', 20, 15, { size: 14, color: '#ffe675' });
    drawPixelText(
      ctx,
      `${GALLERY_GROUPS[this.groupIndex].label}  ${String(cur + 1).padStart(2, '0')}/${String(items.length).padStart(2, '0')}`,
      340,
      16,
      { size: 12, color: '#9ee8ff', align: 'right', bold: false }
    );

    // 4 組分類切換頁籤
    const tabAreaW = 344;
    const tabW = Math.floor(tabAreaW / GALLERY_GROUPS.length);
    GALLERY_GROUPS.forEach((grp, idx) => {
      const tx = 8 + idx * tabW;
      const active = idx === this.groupIndex;
      drawSfcWindow(ctx, tx, 44, tabW - 2, 30, {
        fillTop: active ? '#4a2e0e' : '#101836',
        fillBot: active ? '#261604' : '#080c1c',
        highlight: active,
      });
      drawPixelText(ctx, grp.label, tx + (tabW - 2) / 2, 52, {
        size: 12,
        color: active ? '#ffe878' : '#96a4c9',
        align: 'center',
      });
    });

    // 中央大型精美立繪展示視窗
    drawSfcWindow(ctx, 8, 80, 344, 250, { fillTop: '#16112e', fillBot: '#0a0818' });

    const isWideScene = this.groupIndex === 3;
    const artW = isWideScene ? 250 : 190;
    const artH = 190;
    const artX = Math.round((SCREEN_W - artW) / 2);
    const artY = 90;
    this._drawArtworkFrame(ctx, entry, artX, artY, artW, artH, t);

    // 畫框左右輕巧換張箭頭
    const nudge = Math.sin(t * 5) > 0 ? 2 : 0;
    drawPixelText(ctx, '◀', 24 + nudge, 176, { size: 16, color: '#ffe375' });
    drawPixelText(ctx, '▶', SCREEN_W - 24 - nudge, 176, { size: 16, color: '#ffe375', align: 'right' });

    // 立繪名稱與設定解說
    drawPixelText(ctx, entry.title, SCREEN_W / 2, 287, {
      size: 15,
      color: '#fff2a6',
      align: 'center',
    });
    drawPixelText(ctx, entry.subtitle, SCREEN_W / 2, 308, {
      size: 11,
      color: '#a8d8ff',
      align: 'center',
      bold: false,
    });

    // 下方立繪選擇清單（一次顯示 5 筆，支援 ▲▼ 捲動或直接點選）
    drawSfcWindow(ctx, 8, 336, 344, 182);
    const winSize = 5;
    const start = Math.max(0, Math.min(cur - 2, Math.max(0, items.length - winSize)));
    for (let i = 0; i < winSize; i++) {
      const idx = start + i;
      if (idx >= items.length) break;
      const item = items[idx];
      const y = 348 + i * 32;
      const sel = idx === cur;

      if (sel) {
        ctx.fillStyle = 'rgba(255, 222, 89, 0.18)';
        ctx.fillRect(16, y - 4, 328, 26);
        drawPixelText(ctx, '▶', 20, y, { size: 13, color: '#ffe159' });
      }

      drawPixelText(
        ctx,
        `${String(idx + 1).padStart(2, '0')}. ${item.title}`,
        38,
        y,
        {
          size: 13,
          color: sel ? '#fff2a6' : item.highlight ? '#ffd88a' : '#e6ecff',
          bold: sel,
        }
      );

      drawPixelText(ctx, item.tag, 336, y + 1, {
        size: 11,
        color: sel ? '#ffe675' : '#8ea0c9',
        align: 'right',
        bold: false,
      });
    }

    // 底部操作列
    drawSfcWindow(ctx, 8, 524, 344, 28, { fillTop: '#16112b', fillBot: '#090714' });
    drawPixelText(ctx, '◀▶ 切換類別  ▲▼ 選擇立繪  A 放大  B 回標題', SCREEN_W / 2, 531, {
      size: 11,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }
}
