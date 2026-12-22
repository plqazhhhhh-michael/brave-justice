// SFC 16-bit 標題畫面：DQ 風格寬圓粗體 POP「Brave Justice」LOGO ＋「魔王？不！我才是勇者！」副標 ＋ 共用存檔檢出

import { SCREEN_W, SCREEN_H, RENDER_SCALE, drawSfcWindow, drawPixelText, drawDitherBand } from '../core/sfcDraw.js';
import { formatSaveSummary } from '../core/save.js';

export class TitleScene {
  constructor(app) {
    this.app = app;
    this.cursor = 0;
    this.confirmOverwrite = false;
    this.overwriteCursor = 1; // 預設停在「取消」避免誤刪存檔
    this.toast = '';
    this.toastTimer = 0;
    this.menuItems = [
      { id: 'new_game', label: '開始新遊戲' },
      { id: 'continue', label: '繼續冒險' },
      { id: 'inspector', label: '開發者驗收／測試存檔' },
    ];
  }

  onEnter() {
    this.app.refreshSavePreview();
    this.confirmOverwrite = false;
    this.cursor = this.app.savedPreview ? 1 : 0;
  }

  showToast(msg) {
    this.toast = msg;
    this.toastTimer = 2.4;
  }

  handleCommand(key) {
    if (this.confirmOverwrite) {
      if (key === 'LEFT' || key === 'RIGHT' || key === 'UP' || key === 'DOWN') {
        this.overwriteCursor = this.overwriteCursor === 0 ? 1 : 0;
      } else if (key === 'CANCEL') {
        this.confirmOverwrite = false;
      } else if (key === 'CONFIRM') {
        if (this.overwriteCursor === 0) {
          this.confirmOverwrite = false;
          this.app.startNewGame();
        } else {
          this.confirmOverwrite = false;
        }
      }
      return;
    }

    if (key === 'UP') {
      this.cursor = (this.cursor + this.menuItems.length - 1) % this.menuItems.length;
    } else if (key === 'DOWN') {
      this.cursor = (this.cursor + 1) % this.menuItems.length;
    } else if (key === 'CONFIRM') {
      const selected = this.menuItems[this.cursor];
      if (selected.id === 'new_game') {
        if (this.app.savedPreview) {
          this.confirmOverwrite = true;
          this.overwriteCursor = 1;
        } else {
          this.app.startNewGame();
        }
      } else if (selected.id === 'continue') {
        if (!this.app.savedPreview) {
          this.showToast('尚無存檔！請先開始新遊戲或到驗收頁建立');
        } else {
          this.app.continueGame();
        }
      } else if (selected.id === 'inspector') {
        this.app.setScene('inspector');
      }
    }
  }

  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }
  }

  _drawSkyAndBackdrop(ctx, t, isTrueEnding) {
    if (isTrueEnding) {
      // 真結局通關彩蛋：晴朗藍天與翡翠綠地，徹底反轉陰暗氛圍
      drawDitherBand(ctx, 0, 0, SCREEN_W, 44, '#2d7be0', '#4896f2');
      drawDitherBand(ctx, 0, 44, SCREEN_W, 44, '#5ba9f8', '#90ccf9');
      drawDitherBand(ctx, 0, 88, SCREEN_W, 40, '#a6ddff', '#d6f0ff');

      // 溫暖陽光與緩慢飄動的像素雲
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(194, 18, 16, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(197, 21, 10, 10);

      const cloudShift = Math.floor(t * 6) % 260;
      const drawCloud = (cx, cy) => {
        const x = ((cx + cloudShift) % 270) - 30;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, cy + 4, 28, 6);
        ctx.fillRect(x + 5, cy, 18, 6);
        ctx.fillStyle = '#cfe8ff';
        ctx.fillRect(x + 2, cy + 9, 24, 2);
      };
      drawCloud(20, 26);
      drawCloud(130, 38);

      // 遠山與翠綠草原
      ctx.fillStyle = '#4f9c74';
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.lineTo(42, 104);
      ctx.lineTo(96, 124);
      ctx.lineTo(156, 98);
      ctx.lineTo(212, 120);
      ctx.lineTo(240, 108);
      ctx.lineTo(240, 150);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();

      drawDitherBand(ctx, 0, 126, SCREEN_W, 30, '#3ca34d', '#2b823c');
      drawDitherBand(ctx, 0, 156, SCREEN_W, 114, '#216930', '#164d23');
    } else {
      // 標準魔族夜空：暗紫黑至深緋紅的 SFC 抖動天空
      drawDitherBand(ctx, 0, 0, SCREEN_W, 42, '#0a071a', '#160d30');
      drawDitherBand(ctx, 0, 42, SCREEN_W, 42, '#211142', '#35164a');
      drawDitherBand(ctx, 0, 84, SCREEN_W, 42, '#4a1c4b', '#6d2542');
      drawDitherBand(ctx, 0, 126, SCREEN_W, 24, '#36142d', '#1c0b1d');
      ctx.fillStyle = '#0d0714';
      ctx.fillRect(0, 150, SCREEN_W, 120);

      // 閃爍像素星辰與赤色血月
      const stars = [
        [18, 12], [44, 24], [72, 10], [105, 19], [148, 12],
        [176, 26], [218, 14], [32, 42], [126, 36], [202, 44],
      ];
      stars.forEach(([sx, sy], idx) => {
        const blink = Math.sin(t * 3 + idx * 1.3) > -0.2;
        ctx.fillStyle = blink ? '#f7f2ff' : '#7a68a6';
        ctx.fillRect(sx, sy, blink ? 2 : 1, blink ? 2 : 1);
      });

      // 遠方地平線：白金色人類王都剪影（虛偽的正義高塔）
      ctx.fillStyle = '#d7c89b';
      ctx.fillRect(156, 106, 8, 22);
      ctx.fillRect(166, 96, 10, 32);
      ctx.fillRect(178, 104, 7, 24);
      ctx.fillRect(187, 110, 12, 18);
      ctx.fillStyle = '#fff5c4';
      ctx.fillRect(170, 90, 2, 7);
      ctx.fillRect(168, 93, 6, 2); // 聖殿十字光暈
      ctx.fillRect(169, 102, 2, 4);
      ctx.fillRect(173, 102, 2, 4);

      // 近景左側：傾頹的舊魔王城斷塔剪影
      ctx.fillStyle = '#150d21';
      ctx.fillRect(0, 114, 58, 42);
      ctx.fillRect(6, 92, 16, 24);
      ctx.fillRect(28, 102, 12, 16);
      ctx.fillRect(8, 86, 4, 6);
      ctx.fillRect(16, 88, 4, 4);
      // 城塔暗紫窗光
      ctx.fillStyle = '#c45cff';
      ctx.fillRect(12, 98, 4, 6);
      ctx.fillRect(32, 108, 3, 5);
    }

    // 懸崖前景剪影與飄動披風的魔王後裔（站在左側懸崖望向遠方）
    ctx.fillStyle = isTrueEnding ? '#1e4229' : '#090510';
    ctx.beginPath();
    ctx.moveTo(0, 142);
    ctx.lineTo(54, 142);
    ctx.lineTo(74, 156);
    ctx.lineTo(0, 156);
    ctx.closePath();
    ctx.fill();

    // 魔王後裔 16-bit 小像素剪影（含雙角與隨風飄動的紅紫披風）
    const capeWave = Math.round(Math.sin(t * 5) * 2);
    const hx = 40;
    const hy = 123;
    // 披風
    ctx.fillStyle = '#9c1d3e';
    ctx.fillRect(hx - 7 + capeWave, hy + 7, 8, 10);
    ctx.fillRect(hx - 10 + capeWave, hy + 11, 5, 6);
    // 身體與頭
    ctx.fillStyle = '#1a1226';
    ctx.fillRect(hx, hy + 6, 7, 13);
    ctx.fillRect(hx + 1, hy + 1, 5, 5);
    // 雙角
    ctx.fillStyle = '#ffd56b';
    ctx.fillRect(hx, hy - 2, 2, 3);
    ctx.fillRect(hx + 5, hy - 2, 2, 3);
    // 魔劍劍柄反光
    ctx.fillStyle = '#7de6ff';
    ctx.fillRect(hx + 7, hy + 8, 2, 8);

    // 飄浮魔界鬼火（非真結局）或蒲公英光點（真結局）
    for (let i = 0; i < 6; i++) {
      const fx = (i * 41 + Math.sin(t * 1.4 + i) * 12 + SCREEN_W) % SCREEN_W;
      const fy = 100 + Math.cos(t * 1.8 + i * 1.7) * 16 + (i % 3) * 10;
      ctx.fillStyle = isTrueEnding ? '#fffbe0' : i % 2 === 0 ? '#a96bff' : '#ff6b9a';
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
  }

  // DQ 風格寬圓粗體 POP 英文主標「Brave Justice」（切回 1:1 實體像素繪製，根治 iOS 縮放模糊）
  _drawPopTitleLogo(ctx, t) {
    const S = RENDER_SCALE;
    const cx = (SCREEN_W / 2) * S;
    const pulse = Math.sin(t * 2.5) * 1;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 寬圓粗體 POP 感（水平微拉伸 1.12 倍＋厚圓角描邊）
    ctx.translate(cx, (44 + pulse * 0.4) * S);
    ctx.scale(1.12, 1.0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.font = `900 ${24 * S}px "Arial Rounded MT Bold", "Trebuchet MS", "PingFang TC", sans-serif`;

    // 第一層：厚重立體底影
    ctx.lineWidth = 7 * S;
    ctx.strokeStyle = '#160921';
    ctx.strokeText('Brave', 0, (-10 + 3) * S);
    ctx.strokeText('Justice', 0, (16 + 3) * S);

    // 第二層：DQ 標誌性深藍白外框
    ctx.lineWidth = 5 * S;
    ctx.strokeStyle = '#1d2d6b';
    ctx.strokeText('Brave', 0, -10 * S);
    ctx.strokeText('Justice', 0, 16 * S);

    ctx.lineWidth = 2.5 * S;
    ctx.strokeStyle = '#fff5d1';
    ctx.strokeText('Brave', 0, -10 * S);
    ctx.strokeText('Justice', 0, 16 * S);

    // 第三層：SFC 烈焰金橘 POP 漸層填色
    const gradTop = ctx.createLinearGradient(0, -24 * S, 0, 2 * S);
    gradTop.addColorStop(0, '#fff7a8');
    gradTop.addColorStop(0.45, '#ffbe2e');
    gradTop.addColorStop(1, '#d94814');
    ctx.fillStyle = gradTop;
    ctx.fillText('Brave', 0, -10 * S);

    const gradBot = ctx.createLinearGradient(0, 2 * S, 0, 30 * S);
    gradBot.addColorStop(0, '#ffffff');
    gradBot.addColorStop(0.4, '#ffd754');
    gradBot.addColorStop(1, '#e04f1a');
    ctx.fillStyle = gradBot;
    ctx.fillText('Justice', 0, 16 * S);

    ctx.restore();

    // 中文副標題牌匾：「魔王？不！我才是勇者！」
    drawSfcWindow(ctx, 20, 77, 200, 22, {
      fillTop: '#241038',
      fillBot: '#12071e',
      highlight: true,
    });
    drawPixelText(ctx, '魔王？不！我才是勇者！', SCREEN_W / 2, 82, {
      size: 11,
      color: '#ffe878',
      shadow: '#1b0724',
      align: 'center',
    });
  }

  render(ctx, t) {
    const isTrueEnding = Boolean(this.app.savedPreview?.trueEndingCleared);
    this._drawSkyAndBackdrop(ctx, t, isTrueEnding);
    this._drawPopTitleLogo(ctx, t);

    // 目前存檔狀態摘要小條（若已存在共用存檔）
    const save = this.app.savedPreview;
    drawSfcWindow(ctx, 10, 146, 220, 22, {
      fillTop: save ? '#122247' : '#151526',
      fillBot: '#090b17',
    });
    drawPixelText(
      ctx,
      save ? `存檔：${formatSaveSummary(save)}` : '存檔：尚無紀錄（教會／樓梯共用）',
      SCREEN_W / 2,
      152,
      {
        size: 9,
        color: save ? '#9be8ff' : '#8e98b8',
        align: 'center',
        bold: false,
      }
    );

    // 經典 DQ 標題選單視窗
    drawSfcWindow(ctx, 22, 172, 196, 74);
    this.menuItems.forEach((item, idx) => {
      const y = 181 + idx * 20;
      const isSelected = idx === this.cursor && !this.confirmOverwrite;
      const disabled = item.id === 'continue' && !save;

      if (isSelected) {
        ctx.fillStyle = 'rgba(255, 222, 92, 0.16)';
        ctx.fillRect(28, y - 2, 184, 16);
        const bounce = Math.sin(t * 8) > 0 ? 1 : 0;
        drawPixelText(ctx, '▶', 32 + bounce, y, {
          size: 11,
          color: '#ffe052',
        });
      }

      drawPixelText(ctx, item.label, 46, y, {
        size: 11,
        color: disabled ? '#68718d' : isSelected ? '#fff2a6' : '#f2f6ff',
      });
    });

    // 底部版權／階段提示列
    drawPixelText(ctx, 'PHASE 2 HD｜十字鍵選擇・A確定', SCREEN_W / 2, 253, {
      size: 9,
      color: '#a3b1d9',
      align: 'center',
      bold: false,
    });

    // 覆蓋既有存檔確認小視窗
    if (this.confirmOverwrite) {
      ctx.fillStyle = 'rgba(4, 5, 12, 0.68)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 24, 96, 192, 78, { highlight: true });
      drawPixelText(ctx, '已有冒險存檔！', SCREEN_W / 2, 106, {
        size: 11,
        color: '#ffe26a',
        align: 'center',
      });
      drawPixelText(ctx, '開始新遊戲將覆蓋原本紀錄？', SCREEN_W / 2, 123, {
        size: 10,
        color: '#f2f6ff',
        align: 'center',
        bold: false,
      });

      const opts = ['覆蓋開新檔', '取消返回'];
      opts.forEach((label, idx) => {
        const bx = idx === 0 ? 34 : 126;
        const sel = this.overwriteCursor === idx;
        drawSfcWindow(ctx, bx, 142, 80, 22, {
          fillTop: sel ? '#3d2c0a' : '#141c38',
          fillBot: sel ? '#241804' : '#0a0f22',
          highlight: sel,
        });
        drawPixelText(ctx, label, bx + 40, 148, {
          size: 10,
          color: sel ? '#ffe878' : '#b7c2e2',
          align: 'center',
        });
      });
    }

    // 提示訊息吐司
    if (this.toastTimer > 0 && this.toast) {
      drawSfcWindow(ctx, 12, 114, 216, 26, {
        fillTop: '#381526',
        fillBot: '#1c0913',
        highlight: true,
      });
      drawPixelText(ctx, this.toast, SCREEN_W / 2, 122, {
        size: 9,
        color: '#ffdce8',
        align: 'center',
      });
    }
  }
}
