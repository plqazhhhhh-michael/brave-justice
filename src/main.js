// 遊戲主入口：3/4 滿版 SFC 畫布（360×560 @3x = 1080×1680）、1/4 極簡原創暗黑控制列、圖片資源預載與場景路由

import { SCREEN_W, SCREEN_H, RENDER_SCALE } from './core/sfcDraw.js';
import { preloadAllAssets } from './core/assets.js';
import { InputController } from './core/input.js';
import { createNewGameState, loadSave, writeSave } from './core/save.js';
import { TitleScene } from './scenes/titleScene.js';
import { InspectorScene } from './scenes/inspectorScene.js';
import { TownScene } from './scenes/townScene.js';
import { TavernScene } from './scenes/tavernScene.js';
import { ShopScene } from './scenes/shopScene.js';
import { ChurchScene } from './scenes/churchScene.js';

class BraveJusticeApp {
  constructor() {
    preloadAllAssets();

    this.canvas = document.getElementById('game-canvas');
    this.canvas.width = SCREEN_W * RENDER_SCALE;
    this.canvas.height = SCREEN_H * RENDER_SCALE;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.savedPreview = null;
    this.gameState = null;

    this.scenes = {
      title: new TitleScene(this),
      inspector: new InspectorScene(this),
      town: new TownScene(this),
      tavern: new TavernScene(this),
      shop: new ShopScene(this),
      church: new ChurchScene(this),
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
    this.setScene('town');
  }

  continueGame() {
    const loaded = loadSave();
    if (!loaded) return;
    this.gameState = loaded;
    this.setScene('town');
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.activeScene) {
      if (this.activeScene.update) this.activeScene.update(dt, this.elapsed);
      this.ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
      this.activeScene.render(this.ctx, this.elapsed);
    }

    requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__BRAVE_JUSTICE_APP__ = new BraveJusticeApp();
});
