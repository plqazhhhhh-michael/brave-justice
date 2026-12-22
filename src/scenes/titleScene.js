// SFC 16-bit 標題畫面（360×560 滿版）：正式 SFC 標題背景插畫 ＋ DQ 寬圓立體 POP「Brave Justice」LOGO ＋「魔王？不！我才是勇者！」副標 ＋ 共用存檔檢出

import { SCREEN_W, SCREEN_H, RENDER_SCALE, drawSfcWindow, drawPixelText, drawDitherBand } from '../core/sfcDraw.js';
import { getAsset, drawCoverImage, drawContainImage } from '../core/assets.js';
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
      { id: 'inspector', label: '開發者驗收／全 27 職立繪檢閱' },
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

  _drawBackdrop(ctx, t, isTrueEnding) {
    const bgImg = getAsset(isTrueEnding ? 'title_bg_true_end' : 'title_bg_demon');
    if (bgImg) {
      drawCoverImage(ctx, bgImg, 0, 0, SCREEN_W, SCREEN_H, 0.45);
    } else {
      // 圖片載入前過渡漸層
      if (isTrueEnding) {
        drawDitherBand(ctx, 0, 0, SCREEN_W, 280, '#2d7be0', '#90ccf9');
        drawDitherBand(ctx, 0, 280, SCREEN_W, 280, '#2b823c', '#164d23');
      } else {
        drawDitherBand(ctx, 0, 0, SCREEN_W, 280, '#0a071a', '#4a1c4b');
        drawDitherBand(ctx, 0, 280, SCREEN_W, 280, '#1c0b1d', '#090510');
      }
    }

    // 下半柔和暗幕，保護 DQ 選單高對比而不遮擋中段主視覺（魔王後裔與遠方王都）
    const grad = ctx.createLinearGradient(0, 320, 0, SCREEN_H);
    grad.addColorStop(0, 'rgba(6, 5, 16, 0)');
    grad.addColorStop(0.35, 'rgba(6, 5, 16, 0.56)');
    grad.addColorStop(1, 'rgba(5, 4, 14, 0.86)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 320, SCREEN_W, SCREEN_H - 320);

    // 細緻飄浮魔界鬼火（標準版）或蒲公英光點（真結局版）
    for (let i = 0; i < 8; i++) {
      const fx = Math.round(((i * 49 + Math.sin(t * 1.1 + i * 1.4) * 18) + SCREEN_W) % SCREEN_W);
      const fy = Math.round(165 + Math.cos(t * 1.5 + i * 1.7) * 28 + (i % 4) * 34);
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + i));
      ctx.save();
      ctx.globalAlpha = pulse * 0.85;
      ctx.fillStyle = isTrueEnding ? '#fffbe0' : i % 2 === 0 ? '#a96bff' : '#6be8ff';
      ctx.fillRect(fx, fy, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx + 1, fy + 1, 1, 1);
      ctx.restore();
    }
  }

  // DQ 風格寬圓粗體 POP 英文主標「Brave Justice」（優先繪製正式 SFC 去背 Logo 圖，未載入時使用 1:1 實體像素清晰備援字）
  _drawPopTitleLogo(ctx, t) {
    const floatY = Math.sin(t * 2.2) * 2;
    const logoImg = getAsset('title_logo');

    if (logoImg) {
      drawContainImage(ctx, logoImg, 22, Math.round(14 + floatY), 316, 134);
    } else {
      const S = RENDER_SCALE;
      const cx = (SCREEN_W / 2) * S;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.translate(cx, (76 + floatY) * S);
      ctx.scale(1.1, 1.0);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.font = `900 ${36 * S}px "Arial Rounded MT Bold", "Trebuchet MS", "PingFang TC", sans-serif`;

      ctx.lineWidth = 9 * S;
      ctx.strokeStyle = '#160921';
      ctx.strokeText('Brave', 0, (-16 + 4) * S);
      ctx.strokeText('Justice', 0, (24 + 4) * S);

      ctx.lineWidth = 6 * S;
      ctx.strokeStyle = '#1d2d6b';
      ctx.strokeText('Brave', 0, -16 * S);
      ctx.strokeText('Justice', 0, 24 * S);

      ctx.lineWidth = 3 * S;
      ctx.strokeStyle = '#fff5d1';
      ctx.strokeText('Brave', 0, -16 * S);
      ctx.strokeText('Justice', 0, 24 * S);

      const grad = ctx.createLinearGradient(0, -34 * S, 0, 44 * S);
      grad.addColorStop(0, '#fff7a8');
      grad.addColorStop(0.5, '#ffbe2e');
      grad.addColorStop(1, '#d94814');
      ctx.fillStyle = grad;
      ctx.fillText('Brave', 0, -16 * S);
      ctx.fillText('Justice', 0, 24 * S);
      ctx.restore();
    }

    // 中文副標題牌匾：「魔王？不！我才是勇者！」（1:1 實體像素超清晰繪製）
    drawSfcWindow(ctx, 28, 152, 304, 34, {
      fillTop: '#291242',
      fillBot: '#140822',
      highlight: true,
      alpha: 0.92,
    });
    drawPixelText(ctx, '魔王？不！我才是勇者！', SCREEN_W / 2, 161, {
      size: 16,
      color: '#ffe878',
      shadow: '#1b0724',
      align: 'center',
    });
  }

  render(ctx, t) {
    const isTrueEnding = Boolean(this.app.savedPreview?.trueEndingCleared);
    this._drawBackdrop(ctx, t, isTrueEnding);
    this._drawPopTitleLogo(ctx, t);

    // 目前存檔狀態摘要小條（置於下半部，中段完整露出魔王後裔與遠方王都插畫）
    const save = this.app.savedPreview;
    drawSfcWindow(ctx, 16, 348, 328, 32, {
      fillTop: save ? '#122247' : '#151526',
      fillBot: '#090b17',
      alpha: 0.9,
    });
    drawPixelText(
      ctx,
      save ? `存檔：${formatSaveSummary(save)}` : '存檔：尚無紀錄（教會／樓梯共用）',
      SCREEN_W / 2,
      357,
      {
        size: 12,
        color: save ? '#9be8ff' : '#96a2c4',
        align: 'center',
        bold: false,
      }
    );

    // 經典 DQ 標題選單視窗
    drawSfcWindow(ctx, 24, 388, 312, 128, { alpha: 0.92 });
    this.menuItems.forEach((item, idx) => {
      const y = 403 + idx * 36;
      const isSelected = idx === this.cursor && !this.confirmOverwrite;
      const disabled = item.id === 'continue' && !save;

      if (isSelected) {
        ctx.fillStyle = 'rgba(255, 222, 92, 0.18)';
        ctx.fillRect(32, y - 5, 296, 28);
        const bounce = Math.sin(t * 8) > 0 ? 2 : 0;
        drawPixelText(ctx, '▶', 38 + bounce, y, {
          size: 15,
          color: '#ffe052',
        });
      }

      drawPixelText(ctx, item.label, 60, y, {
        size: 15,
        color: disabled ? '#68718d' : isSelected ? '#fff2a6' : '#f2f6ff',
      });
    });

    // 底部提示列
    drawPixelText(ctx, 'SFC 16-BIT HD｜十字鍵選擇・A 確定', SCREEN_W / 2, 529, {
      size: 12,
      color: '#b8c6eb',
      align: 'center',
      bold: false,
    });

    // 覆蓋既有存檔確認小視窗
    if (this.confirmOverwrite) {
      ctx.fillStyle = 'rgba(4, 5, 12, 0.72)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 30, 198, 300, 140, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, '已有冒險存檔！', SCREEN_W / 2, 214, {
        size: 16,
        color: '#ffe26a',
        align: 'center',
      });
      drawPixelText(ctx, '開始新遊戲將覆蓋原本紀錄？', SCREEN_W / 2, 244, {
        size: 14,
        color: '#f2f6ff',
        align: 'center',
        bold: false,
      });

      const opts = ['覆蓋開新檔', '取消返回'];
      opts.forEach((label, idx) => {
        const bx = idx === 0 ? 44 : 188;
        const sel = this.overwriteCursor === idx;
        drawSfcWindow(ctx, bx, 282, 128, 38, {
          fillTop: sel ? '#3d2c0a' : '#141c38',
          fillBot: sel ? '#241804' : '#0a0f22',
          highlight: sel,
        });
        drawPixelText(ctx, label, bx + 64, 293, {
          size: 14,
          color: sel ? '#ffe878' : '#b7c2e2',
          align: 'center',
        });
      });
    }

    // 提示訊息吐司
    if (this.toastTimer > 0 && this.toast) {
      drawSfcWindow(ctx, 20, 260, 320, 44, {
        fillTop: '#381526',
        fillBot: '#1c0913',
        highlight: true,
        alpha: 0.96,
      });
      drawPixelText(ctx, this.toast, SCREEN_W / 2, 274, {
        size: 13,
        color: '#ffdce8',
        align: 'center',
      });
    }
  }
}
