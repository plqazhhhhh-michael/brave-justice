// 遊戲主入口：3/4 滿版 SFC 畫布（360×560 @3x = 1080×1680）、1/4 極簡原創暗黑控制列、圖片預載、小地圖觸控轉發與場景路由（階段一～三完整版）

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
import { DungeonScene } from './scenes/dungeonScene.js';
import { BattleScene } from './scenes/battleScene.js';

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
      dungeon: new DungeonScene(this),
      battle: new BattleScene(this),
    };
    this.activeScene = null;

    this._bindBezelControls();
    this._bindCanvasTap();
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

  // 支援直接在畫面上點觸互動（例如點擊迷宮右上角局部小地圖展開「全層大地圖」）
  _bindCanvasTap() {
    if (!this.canvas) return;
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.activeScene || !this.activeScene.handleCanvasTap) return;
      const rect = this.canvas.getBoundingClientRect();
      // 精準計算 object-fit: contain 下的實際渲染矩形
      const canvasRatio = SCREEN_W / SCREEN_H;
      const rectRatio = rect.width / rect.height;
      let renderW = rect.width;
      let renderH = rect.height;
      let offX = 0;
      let offY = 0;
      if (rectRatio > canvasRatio) {
        renderW = rect.height * canvasRatio;
        offX = (rect.width - renderW) / 2;
      } else {
        renderH = rect.width / canvasRatio;
        offY = (rect.height - renderH) / 2;
      }
      const lx = ((e.clientX - rect.left - offX) / renderW) * SCREEN_W;
      const ly = ((e.clientY - rect.top - offY) / renderH) * SCREEN_H;
      if (lx >= 0 && lx <= SCREEN_W && ly >= 0 && ly <= SCREEN_H) {
        this.activeScene.handleCanvasTap(lx, ly);
      }
    });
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

  enterDungeon(stageId, floorNum = 1, fromStairsSave = false) {
    const dungeon = this.scenes.dungeon;
    if (!dungeon) return;
    dungeon.enterStage(stageId, floorNum, fromStairsSave);
    this.activeScene = dungeon;
  }

  startBattle(config) {
    const battle = this.scenes.battle;
    if (!battle) return;
    battle.startBattle(config);
    this.activeScene = battle;
  }

  returnFromBattle({ outcome, isBoss, stageId }) {
    if (outcome === 'wipeout') {
      this.setScene('church');
      this.scenes.church.msg = '大祭司：「魔神已喚回你們的靈魂，重整旗鼓吧！」';
      return;
    }
    if (isBoss && outcome === 'victory') {
      this.setScene('town');
      this.scenes.town.banner =
        stageId < 6
          ? `凱旋歸來！第${stageId + 1}大關傳送門已點亮解鎖！`
          : '★ 恭喜擊破王都最終勇者！魔族的復仇圓滿達成！';
      return;
    }
    // 一般戰勝或逃跑：無縫切回原迷宮座標繼續探索
    const dungeon = this.scenes.dungeon;
    if (dungeon && dungeon.floor) {
      dungeon.mode = 'explore';
      dungeon.anim.swirlProgress = 0;
      this.activeScene = dungeon;
    } else {
      this.setScene('town');
    }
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
    // 依企劃書 5.1 節共用存檔規則：若上次存於迷宮樓梯，直接於該層樓梯恢復！
    if (loaded.location?.type === 'stairs') {
      this.enterDungeon(loaded.location.stageId || 1, loaded.location.floor || 1, true);
    } else {
      this.setScene('town');
    }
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
