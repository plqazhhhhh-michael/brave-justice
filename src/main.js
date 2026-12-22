// 遊戲主入口：掌機殼管理、SFC 240×270 主迴圈、CRT 掃描線切換與第一階段場景路由

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawDitherBand } from './core/sfcDraw.js';
import { InputController } from './core/input.js';
import { createNewGameState, loadSave, writeSave, formatSaveSummary } from './core/save.js';
import { PLAYER_JOB_MAP } from './data/allies.js';
import { TitleScene } from './scenes/titleScene.js';
import { InspectorScene } from './scenes/inspectorScene.js';

// 第一階段開局／讀檔後之「暗黑城鎮（據點預告畫面）」，第二階段將正式替換為完整三大建築＋選關系統
class Phase1TownPreviewScene {
  constructor(app) {
    this.app = app;
    this.cursor = 0;
    this.options = [
      '酒館（第二階段實裝：招募／10人寄存／路人）',
      '武器裝備店（第二階段實裝：買賣與裝備）',
      '暗黑聖堂（立即測試存檔並驗證）',
      '開始冒險（第二階段實裝：6大關點亮選關）',
    ];
    this.msg = '歡迎回到魔族據點！按「A確定」測試或「B取消」回標題';
  }

  onEnter() {
    this.cursor = 2; // 預設停在暗黑聖堂方便馬上測試存檔
    this.msg = '已載入冒險狀態！按 A 體驗暗黑聖堂存檔，或 B 回標題';
  }

  handleCommand(key) {
    if (key === 'CANCEL') {
      this.app.setScene('title');
      return;
    }
    if (key === 'UP') {
      this.cursor = (this.cursor + this.options.length - 1) % this.options.length;
    } else if (key === 'DOWN') {
      this.cursor = (this.cursor + 1) % this.options.length;
    } else if (key === 'CONFIRM') {
      if (this.cursor === 2) {
        const res = writeSave(this.app.gameState, { type: 'church', stageId: 1, floor: 1 });
        this.app.refreshSavePreview();
        this.msg = res.ok
          ? '暗黑聖堂已寫入共用存檔！按 B 回標題即可看到紀錄'
          : `存檔失敗：${res.error}`;
      } else {
        this.msg = '此建築將於第二階段（魔族據點系統）正式開啟！';
      }
    }
  }

  update() {}

  render(ctx) {
    // 100% 魔族風格據點暗紫夜空預覽
    drawDitherBand(ctx, 0, 0, SCREEN_W, 88, '#170a2b', '#2b1245');
    ctx.fillStyle = '#0e071a';
    ctx.fillRect(0, 88, SCREEN_W, 182);

    // 簡易魔族三大建築剪影
    ctx.fillStyle = '#1d1033';
    ctx.fillRect(14, 52, 54, 40); // 酒館
    ctx.fillRect(88, 42, 64, 50); // 武器裝備店
    ctx.fillRect(168, 30, 56, 62); // 暗黑聖堂尖塔
    ctx.fillStyle = '#ff914d';
    ctx.fillRect(28, 66, 10, 10);
    ctx.fillRect(110, 62, 16, 12);
    ctx.fillStyle = '#b97aff';
    ctx.fillRect(192, 46, 8, 16);

    const state = this.app.gameState;
    const hero = state?.party?.[0];
    const jobName = hero ? PLAYER_JOB_MAP[hero.jobId]?.name || hero.jobId : '魔王後裔';

    drawSfcWindow(ctx, 8, 8, 224, 42, { highlight: true });
    drawPixelText(ctx, `魔族據點・第${state?.cycle || 1}輪（階段一預告）`, 15, 14, {
      size: 10,
      color: '#ffe570',
    });
    drawPixelText(
      ctx,
      `${hero?.name || '魔王後裔'} Lv.${hero?.level || 1} [${jobName}]｜${state?.gold ?? 180}G`,
      15,
      30,
      { size: 9, color: '#b4ecff', bold: false }
    );

    drawSfcWindow(ctx, 8, 96, 224, 104);
    this.options.forEach((label, idx) => {
      const y = 105 + idx * 22;
      const sel = idx === this.cursor;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.16)';
        ctx.fillRect(14, y - 2, 212, 17);
        drawPixelText(ctx, '▶', 16, y, { size: 9, color: '#ffe159' });
      }
      drawPixelText(ctx, label.slice(0, 22), 27, y, {
        size: 9,
        color: sel ? '#fff2a6' : '#dfe7ff',
        bold: sel,
      });
    });

    drawSfcWindow(ctx, 8, 206, 224, 56, { fillTop: '#16112b', fillBot: '#090714' });
    drawPixelText(ctx, `存檔：${formatSaveSummary(this.app.savedPreview)}`, 15, 214, {
      size: 8,
      color: '#95e7ff',
      bold: false,
    });
    drawPixelText(ctx, this.msg.slice(0, 26), 15, 229, {
      size: 9,
      color: '#fff4c2',
      bold: false,
    });
    if (this.msg.length > 26) {
      drawPixelText(ctx, this.msg.slice(26), 15, 243, {
        size: 9,
        color: '#fff4c2',
        bold: false,
      });
    }
  }
}

class BraveJusticeApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.savedPreview = null;
    this.gameState = null;

    this.scenes = {
      title: new TitleScene(this),
      inspector: new InspectorScene(this),
      townPreview: new Phase1TownPreviewScene(this),
    };
    this.activeScene = null;

    this._bindBezelControls();
    this.input = new InputController((key) => {
      if (this.activeScene && this.activeScene.handleCommand) {
        this.activeScene.handleCommand(key);
      }
    });

    this.refreshSavePreview();
    this.setScene('title');
    this.lastTime = performance.now();
    this.elapsed = 0;
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindBezelControls() {
    const crtBtn = document.getElementById('btn-crt');
    const viewport = document.getElementById('viewport-frame');
    if (crtBtn && viewport) {
      crtBtn.addEventListener('click', () => {
        const next = !viewport.classList.contains('crt-on');
        viewport.classList.toggle('crt-on', next);
        crtBtn.setAttribute('aria-pressed', String(next));
      });
    }
  }

  refreshSavePreview() {
    this.savedPreview = loadSave();
  }

  setScene(name) {
    const next = this.scenes[name];
    if (!next) return;
    this.activeScene = next;
    if (next.onEnter) next.onEnter();
  }

  startNewGame() {
    this.gameState = createNewGameState();
    writeSave(this.gameState, { type: 'church', stageId: 1, floor: 1 });
    this.refreshSavePreview();
    this.setScene('townPreview');
  }

  continueGame() {
    const loaded = loadSave();
    if (!loaded) return;
    this.gameState = loaded;
    this.setScene('townPreview');
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.activeScene) {
      if (this.activeScene.update) this.activeScene.update(dt, this.elapsed);
      this.ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
      this.activeScene.render(this.ctx, this.elapsed);
    }

    requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__BRAVE_JUSTICE_APP__ = new BraveJusticeApp();
});
