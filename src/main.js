// 遊戲主入口：3/4 滿版 SFC 畫布（360×560 @3x = 1080×1680）、1/4 極簡原創暗黑控制列、圖片預載、16-bit 音訊、小地圖觸控轉發與完整一～六階段場景路由

import { SCREEN_W, SCREEN_H, RENDER_SCALE } from './core/sfcDraw.js';
import { preloadAllAssets } from './core/assets.js';
import { SoundEngine } from './core/audio.js';
import { InputController } from './core/input.js';
import { createNewGameState, createNewGamePlusState, loadSave, writeSave } from './core/save.js';
import { InstallGuideScene } from './scenes/installGuideScene.js';
import { TitleScene } from './scenes/titleScene.js';
import { InspectorScene } from './scenes/inspectorScene.js';
import { TownScene } from './scenes/townScene.js';
import { TavernScene } from './scenes/tavernScene.js';
import { ShopScene } from './scenes/shopScene.js';
import { ChurchScene } from './scenes/churchScene.js';
import { DungeonScene } from './scenes/dungeonScene.js';
import { BattleScene } from './scenes/battleScene.js';
import { EndingScene } from './scenes/endingScene.js';

class BraveJusticeApp {
  constructor() {
    preloadAllAssets();

    this.canvas = document.getElementById('game-canvas');
    this.canvas.width = SCREEN_W * RENDER_SCALE;
    this.canvas.height = SCREEN_H * RENDER_SCALE;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.audio = new SoundEngine();
    this.savedPreview = null;
    this.gameState = null;

    this.scenes = {
      install_guide: new InstallGuideScene(this),
      title: new TitleScene(this),
      inspector: new InspectorScene(this),
      town: new TownScene(this),
      tavern: new TavernScene(this),
      shop: new ShopScene(this),
      church: new ChurchScene(this),
      dungeon: new DungeonScene(this),
      battle: new BattleScene(this),
      ending: new EndingScene(this),
    };
    this.activeScene = null;

    this._bindAudioUnlock();
    this._bindBezelControls();
    this._bindCanvasTap();
    this.input = new InputController((key) => {
      this.audio.unlock();
      // 非迷宮自由移動時，方向鍵與確認／取消給予清脆 16-bit 介面回饋
      const inDungeonWalk = this.activeScene === this.scenes.dungeon && this.scenes.dungeon.mode === 'explore';
      if (!inDungeonWalk) {
        if (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(key)) this.audio.playSfx('cursor');
        else if (key === 'CANCEL') this.audio.playSfx('cancel');
      }
      if (this.activeScene && this.activeScene.handleCommand) {
        this.activeScene.handleCommand(key);
      }
    });

    this.refreshSavePreview();
    // 若使用者已透過 iOS「加入主畫面」以 PWA 獨立全螢幕模式開啟，直接進標題；否則先顯示 iOS 安裝遊戲說明頁
    const isStandalonePwa =
      window.navigator?.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    this.setScene(isStandalonePwa ? 'title' : 'install_guide');
    this.lastTime = performance.now();
    this.elapsed = 0;
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindAudioUnlock() {
    const unlockOnce = () => {
      this.audio.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
  }

  _bindBezelControls() {
    const audioBtn = document.getElementById('btn-audio');
    if (audioBtn) {
      const syncAudioBtn = () => {
        const on = !this.audio.muted;
        audioBtn.textContent = on ? '♪ ON' : '♪ OFF';
        audioBtn.setAttribute('aria-pressed', String(on));
      };
      syncAudioBtn();
      audioBtn.addEventListener('click', () => {
        this.audio.toggleMute();
        syncAudioBtn();
      });
    }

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
    if (name === 'title' || name === 'inspector') {
      this.audio.playBgm('title');
    } else if (['town', 'tavern', 'shop', 'church'].includes(name)) {
      this.audio.playBgm('town');
    }
    if (next.onEnter) next.onEnter();
  }

  enterDungeon(stageId, floorNum = 1, fromStairsSave = false) {
    const dungeon = this.scenes.dungeon;
    if (!dungeon) return;
    dungeon.enterStage(stageId, floorNum, fromStairsSave);
    this.activeScene = dungeon;
    this.audio.playBgm(`dungeon_${Math.max(1, Math.min(6, stageId))}`);
  }

  startBattle(config) {
    const battle = this.scenes.battle;
    if (!battle) return;
    battle.startBattle(config);
    this.activeScene = battle;
    if (config.isBoss) {
      this.audio.playBgm(config.stage?.id === 6 ? 'final_boss' : 'boss');
    } else {
      this.audio.playBgm('battle');
    }
  }

  startEnding(type, options = {}) {
    const ending = this.scenes.ending;
    if (!ending) return;
    ending.startEnding(type, options);
    this.activeScene = ending;
  }

  startNewGamePlus() {
    const source = this.gameState || loadSave() || createNewGameState();
    this.gameState = createNewGamePlusState(source);
    writeSave(this.gameState, { type: 'church', stageId: 1, floor: 1 });
    this.refreshSavePreview();
    this.setScene('town');
    this.scenes.town.banner = `★ 穿越開啟第 ${this.gameState.cycle} 輪（NG+）！主角 Lv.${this.gameState.party[0].level} 與神裝完整保留！`;
  }

  returnFromBattle({ outcome, isBoss, stageId, isTrueBoss = false }) {
    if (outcome === 'wipeout') {
      this.setScene('church');
      this.scenes.church.msg = '大祭司：「魔神已喚回你們的靈魂，重整旗鼓吧！」';
      return;
    }
    if (isBoss && outcome === 'victory') {
      // 第 6 大關擊破最終勇者 → 自動進入對應的三套 8 FPS 破關動畫！
      if (stageId === 6) {
        const cycle = this.gameState?.cycle || 1;
        const endingType = cycle >= 2 ? 'ngplus' : isTrueBoss ? 'true' : 'normal';
        this.startEnding(endingType);
        return;
      }
      this.setScene('town');
      this.scenes.town.banner = `凱旋歸來！第${stageId + 1}大關傳送門已點亮解鎖！`;
      return;
    }
    // 一般戰勝或逃跑：無縫切回原迷宮座標繼續探索
    const dungeon = this.scenes.dungeon;
    if (dungeon && dungeon.floor) {
      dungeon.mode = 'explore';
      dungeon.anim.swirlProgress = 0;
      this.activeScene = dungeon;
      this.audio.playBgm(`dungeon_${Math.max(1, Math.min(6, dungeon.stage?.id || 1))}`);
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
