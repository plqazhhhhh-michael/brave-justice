// 第六階段（6.1＋6.2）：三套 SFC 16-bit 8 FPS（約 1 分鐘）破關點陣動畫 ＋ 魔界之神第二輪（NG+）穿越選擇對話框
// 結局 A（normal）：第一輪一般結局 — 暗黑霸王凱旋
// 結局 B（true）：隱藏真結局 — 虛假石碑崩塌、陰暗魔界反轉成陽光綠地！
// 結局 C（ngplus）：第二輪專屬獨立爆笑破關畫面 — 秒殺全 Boss 蒙太奇、魔界之神酒館乾杯、露台魔藥茶

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';
import { getAsset, drawCoverImage, drawContainImage } from '../core/assets.js';
import { drawBossSprite } from '../core/battleSprites.js';
import { STAGES } from '../data/stages.js';
import { createNewGamePlusState, writeSave } from '../core/save.js';

const ENDING_DURATION = 60; // 每套破關動畫 60 秒（8 FPS = 480 格逐格演出）
const STAGE_BOX = { x: 10, y: 42, w: 340, h: 252 };

const ENDING_SCRIPTS = {
  normal: {
    badge: 'ENDING A｜暗黑霸王凱旋',
    bgm: 'ending_normal',
    acts: [
      {
        start: 0,
        end: 15,
        title: '第一幕：聖劍折斷的王都大聖殿',
        lines: [
          '王都大聖殿的煙硝漸漸散去，',
          '象徵虛偽正義的傳說勇者單膝跪地、聖劍應聲折斷。',
          '新任魔王的暗紅披風，在皇家紅毯上獵獵作響……',
        ],
      },
      {
        start: 15,
        end: 30,
        title: '第二幕：魔族大軍奪回秘寶',
        lines: [
          '落難多年的魔族夥伴們高舉火把與破損戰旗，',
          '從王都寶庫奪回祖先世代守護的金銀與魔礦。',
          '久違的歡呼聲，在暗紫色的魔界夜空下迴盪不絕！',
        ],
      },
      {
        start: 30,
        end: 45,
        title: '第三幕：新任魔王的暗黑紀元',
        lines: [
          '主角登上重新矗立的黑曜王座，',
          '窗外的人類城邦在雷雲陰影下瑟瑟發抖。',
          '百年前的血仇，終於由這一代親手討回……',
        ],
      },
      {
        start: 45,
        end: 60,
        title: '終幕：未解開的百年汙名',
        lines: [
          '「復仇完成了……',
          '　但世人眼中，我終究還是『魔王』。」',
        ],
      },
    ],
    credits: [
      'BRAVE JUSTICE — NORMAL ENDING',
      '策劃與世界觀：魔王？不！我才是勇者！',
      'SFC 16-BIT HD 視覺重製引擎',
      '全 27 魔族職業 × 28 人類敵職 × 7 大 Boss',
      '感謝遊玩！等待揭開真結局之日……',
    ],
  },

  true: {
    badge: 'TRUE ENDING｜真正的勇者',
    bgm: 'ending_true',
    acts: [
      {
        start: 0,
        end: 15,
        title: '第一幕：百年偽善終被戳破',
        lines: [
          '初代勇者周身的虛假聖光轟然碎裂！',
          '他懷中掉落了百年前背叛老魔王的密約卷軸，',
          '以及被盜走延壽百年的魔界聖核……',
        ],
      },
      {
        start: 15,
        end: 30,
        title: '第二幕：虛假正義的石碑崩塌',
        lines: [
          '大聖殿廣場上歌頌初代勇者的金石巨像轟然崩毀！',
          '人類百姓與騎士們震驚地放下武器，',
          '終於看清誰才是百年前真正守護大陸的英雄。',
        ],
      },
      {
        start: 30,
        end: 45,
        title: '第三幕：魔核歸位・陰暗魔界翻轉！',
        lines: [
          '老魔王的魔界聖核歸還大地——',
          '盤踞魔界百年的紫黑烏雲瞬間被金黃朝陽驅散，',
          '焦黑荒土綻放出漫山遍野的翠綠草地與繁花！',
        ],
      },
      {
        start: 45,
        end: 60,
        title: '終幕：Brave Justice — 我才是勇者！',
        lines: [
          '人類與魔族在陽光綠地上並肩重建家園。',
          '魔界之主望向嶄新的晴空露出釋懷微笑：',
          '「世人叫我魔王？不——我才是真正的勇者！」',
        ],
      },
    ],
    credits: [
      'BRAVE JUSTICE — TRUE ENDING',
      '標題畫面「陽光綠地」彩蛋已永久解鎖！',
      '故事企劃＆美術指導：Brave Justice 開發團隊',
      '全 81 張 SFC 16-bit 像素美術與原創晶片音樂',
      'THANK YOU FOR PLAYING — TRUE HERO!',
    ],
  },

  ngplus: {
    badge: 'NG+ COMPLETE｜二輪無雙爆笑破關',
    bgm: 'ending_ngplus',
    acts: [
      {
        start: 0,
        end: 20,
        title: '第一幕：全關 Boss 集體懷疑人生',
        lines: [
          '滿等神裝的新任魔王一路橫掃六大關——',
          '從鐵壁騎士長到王都最終勇者全都一回合看傻眼：',
          '「等等，歷史書上可沒寫魔族強成這樣啊？！」',
        ],
      },
      {
        start: 20,
        end: 40,
        title: '第二幕：魔界之神暗影酒場狂歡夜',
        lines: [
          '暗影酒場今晚通宵免費暢飲！',
          '魔界之神親自和老骨頭、哥布林、獨角老匠舉杯大笑，',
          '牆上掛滿了從勇者身上順手帶回來的頭盔與斷劍。',
        ],
      },
      {
        start: 40,
        end: 60,
        title: '終幕：新魔王宮露台的悠閒魔藥茶',
        lines: [
          '陽光灑在綠意盎然的新魔王宮露台上，',
          '魔王大人悠閒喝著熱騰騰的魔藥茶，夥伴們在一旁打鬧。',
          'BRAVE JUSTICE — 二輪無雙完全制霸！',
        ],
      },
    ],
    credits: [
      'BRAVE JUSTICE — NG+ COMPLETE!',
      '二輪無雙全 Boss 吐槽彩蛋全數解鎖',
      '暗影酒場三巨頭全體致敬魔王大人！',
      '歡迎隨時於標題或暗黑聖堂再次挑戰！',
    ],
  },
};

export class EndingScene {
  constructor(app) {
    this.app = app;
    this.endingType = 'normal'; // 'normal' | 'true' | 'ngplus'
    this.elapsed = 0;
    this.phase = 'playing'; // 'playing' | 'demon_god' | 'ngplus_done'
    this.godCursor = 0; // 0 = 黃底「我要回去」, 1 = 一般色「能打敗勇者，我已經滿足了」
    this.previewMode = false;
  }

  startEnding(type = 'normal', options = {}) {
    this.endingType = ENDING_SCRIPTS[type] ? type : 'normal';
    this.elapsed = 0;
    this.phase = 'playing';
    this.godCursor = 0;
    this.previewMode = Boolean(options.previewMode);

    // 若達成真結局，立刻寫入 trueEndingCleared 旗標解鎖標題陽光綠地彩蛋
    if (this.endingType === 'true' && this.app.gameState && !this.previewMode) {
      this.app.gameState.trueEndingCleared = true;
      writeSave(this.app.gameState, { type: 'church', stageId: 6, floor: 1 });
      this.app.refreshSavePreview();
    }

    const script = ENDING_SCRIPTS[this.endingType];
    if (this.app.audio) {
      this.app.audio.playBgm(script.bgm);
    }
  }

  _finishPlayback() {
    if (this.endingType === 'ngplus') {
      this.phase = 'ngplus_done';
    } else {
      // 第一輪一般結局／隱藏真結局播畢 → 彈出「魔界之神」穿越對話框！
      this.phase = 'demon_god';
      this.godCursor = 0;
    }
    this.app.audio?.playSfx('blessing');
  }

  _jumpToNextAct() {
    const acts = ENDING_SCRIPTS[this.endingType].acts;
    const next = acts.find((a) => a.start > this.elapsed + 0.3);
    if (next) {
      this.elapsed = next.start;
      this.app.audio?.playSfx('cursor');
    } else {
      this.elapsed = ENDING_DURATION;
      this._finishPlayback();
    }
  }

  handleCommand(key) {
    if (this.phase === 'playing') {
      if (key === 'CONFIRM') {
        this._jumpToNextAct();
      } else if (key === 'CANCEL') {
        this.elapsed = ENDING_DURATION;
        this._finishPlayback();
      }
      return;
    }

    if (this.phase === 'ngplus_done') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        this.app.audio?.playSfx('confirm');
        this.app.setScene('title');
      }
      return;
    }

    // 魔界之神穿越選擇對話框（同等大小雙按鈕）
    if (this.phase === 'demon_god') {
      if (key === 'LEFT' || key === 'RIGHT' || key === 'UP' || key === 'DOWN') {
        this.godCursor = this.godCursor === 0 ? 1 : 0;
        this.app.audio?.playSfx('cursor');
      } else if (key === 'CONFIRM') {
        if (this.godCursor === 0) {
          // 🟨 「我要回去」→ 啟動第二輪（New Game+），僅保留主角等級／職業／裝備
          this.app.audio?.playSfx('master');
          this.app.startNewGamePlus();
        } else {
          // ⬜ 「能打敗勇者，我已經滿足了」→ 回到標題畫面（保留真結局陽光綠地彩蛋）
          this.app.audio?.playSfx('confirm');
          this.app.setScene('title');
        }
      }
    }
  }

  update(dt) {
    if (this.phase !== 'playing') return;
    this.elapsed += dt;
    if (this.elapsed >= ENDING_DURATION) {
      this.elapsed = ENDING_DURATION;
      this._finishPlayback();
    }
  }

  _getCurrentAct(t8) {
    const acts = ENDING_SCRIPTS[this.endingType].acts;
    for (const a of acts) {
      if (t8 >= a.start && t8 < a.end) return a;
    }
    return acts[acts.length - 1];
  }

  // 8 FPS 逐格動畫渲染主視覺舞台
  _renderStage8Fps(ctx, frame, t8) {
    const { x, y, w, h } = STAGE_BOX;
    drawSfcWindow(ctx, x - 2, y - 2, w + 4, h + 4, { highlight: true, alpha: 1 });

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (this.endingType === 'normal') {
      this._renderEndingAStage(ctx, frame, t8, x, y, w, h);
    } else if (this.endingType === 'true') {
      this._renderEndingBStage(ctx, frame, t8, x, y, w, h);
    } else {
      this._renderEndingCStage(ctx, frame, t8, x, y, w, h);
    }

    // 經典 SFC 電影感上下黑邊微框
    ctx.fillStyle = 'rgba(4, 4, 12, 0.42)';
    ctx.fillRect(x, y, w, 12);
    ctx.fillRect(x, y + h - 12, w, 12);
    ctx.restore();
  }

  _drawPannedImage(ctx, assetKey, x, y, w, h, progress, zoom = 1.08, dirX = 1) {
    const img = getAsset(assetKey);
    if (!img) {
      ctx.fillStyle = '#120d26';
      ctx.fillRect(x, y, w, h);
      return;
    }
    const zw = Math.round(w * zoom);
    const zh = Math.round(h * zoom);
    const maxShiftX = zw - w;
    const shiftX = Math.round(maxShiftX * (dirX > 0 ? progress : 1 - progress));
    const shiftY = Math.round((zh - h) * 0.5);
    drawCoverImage(ctx, img, x - shiftX, y - shiftY, zw, zh, 0.5);
  }

  _renderEndingAStage(ctx, frame, t8, x, y, w, h) {
    if (t8 < 15) {
      // Act 1：王都大聖殿煙硝 ＋ 傳說勇者倒影與魔族披風火花
      const p = t8 / 15;
      this._drawPannedImage(ctx, 'boss_room:6', x, y, w, h, p, 1.08, 1);
      ctx.fillStyle = 'rgba(18, 8, 28, 0.36)';
      ctx.fillRect(x, y, w, h);
      // 單膝搖晃的傳說勇者（隨進度漸淡）
      const shake = frame % 2 === 0 ? -1 : 1;
      drawBossSprite(ctx, 'boss_legendary_hero', x + w / 2 + shake, y + h * 0.62, 132, t8, {
        hitFlash: frame % 16 === 0,
      });
      // 8 FPS 飄浮紫紅餘燼
      for (let i = 0; i < 14; i++) {
        const px = x + ((i * 37 + frame * 3) % w);
        const py = y + h - ((i * 23 + frame * 5) % h);
        ctx.fillStyle = i % 2 === 0 ? '#ff6b4a' : '#ffe066';
        ctx.fillRect(px, py, 3, 3);
      }
    } else if (t8 < 30) {
      // Act 2：魔族軍隊高舉火把奪回秘寶
      const p = (t8 - 15) / 15;
      this._drawPannedImage(ctx, 'ending_a_march', x, y, w, h, p, 1.1, 1);
      for (let i = 0; i < 12; i++) {
        const px = x + ((i * 41 + frame * 2) % w);
        const py = y + h - ((i * 29 + frame * 4) % h);
        ctx.fillStyle = (frame + i) % 2 === 0 ? '#ffae42' : '#fff08a';
        ctx.fillRect(px, py, 3, 3);
      }
    } else {
      // Act 3 & 4：黑曜王座上的新任魔王 ＋ 窗外暗紫雷雲
      const p = Math.min(1, (t8 - 30) / 30);
      this._drawPannedImage(ctx, 'ending_a_throne', x, y, w, h, p, 1.08, -1);
      if (frame % 24 === 0 || frame % 24 === 2) {
        ctx.fillStyle = 'rgba(210, 185, 255, 0.22)';
        ctx.fillRect(x, y, w, h);
      }
      if (t8 >= 45) {
        ctx.fillStyle = 'rgba(6, 5, 16, 0.35)';
        ctx.fillRect(x, y, w, h);
        drawPixelText(ctx, 'NORMAL ENDING', x + w / 2, y + 26, { size: 15, color: '#d8c4ff', align: 'center' });
      }
    }
  }

  _renderEndingBStage(ctx, frame, t8, x, y, w, h) {
    if (t8 < 15) {
      // Act 1：初代勇者虛假聖光碎裂 ＋ 翡翠魔界聖核升空
      const p = t8 / 15;
      this._drawPannedImage(ctx, 'boss_room:6', x, y, w, h, p, 1.06, 1);
      const shake = (frame % 2 === 0 ? 3 : -3) * (1 - p * 0.5);
      drawBossSprite(ctx, 'boss_first_hero', x + w / 2 + shake, y + h * 0.62, 138, t8, {
        hitFlash: frame % 6 === 0,
      });
      // 升空的聖核光芒
      const orbY = Math.round(y + h * 0.58 - p * 86);
      ctx.fillStyle = 'rgba(130, 255, 180, 0.38)';
      ctx.beginPath();
      ctx.arc(x + w / 2, orbY, 16 + (frame % 4) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(x + w / 2 - 4, orbY - 4, 8, 8);
    } else if (t8 < 30) {
      // Act 2：虛假石碑崩塌・真相大白
      const p = (t8 - 15) / 15;
      this._drawPannedImage(ctx, 'ending_b_truth', x, y, w, h, p, 1.09, 1);
      // 8 FPS 金色陽光粒子灑落
      for (let i = 0; i < 16; i++) {
        const px = x + ((i * 31 + frame * 2) % w);
        const py = y + ((i * 27 + frame * 4) % h);
        ctx.fillStyle = i % 2 === 0 ? '#fff7a8' : '#ffffff';
        ctx.fillRect(px, py, 3, 3);
      }
    } else if (t8 < 45) {
      // Act 3：★ 高潮視覺反轉！陰暗紫黑魔界被金色光幕橫掃反轉成陽光綠地！
      const p = (t8 - 30) / 15;
      const darkImg = getAsset('title_bg_demon') || getAsset('town_hub');
      const brightImg = getAsset('title_bg_true_end');
      if (darkImg) drawCoverImage(ctx, darkImg, x, y, w, h, 0.5);

      const splitX = Math.round(x + w * Math.min(1, p * 1.15));
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, Math.max(0, splitX - x), h);
      ctx.clip();
      if (brightImg) drawCoverImage(ctx, brightImg, x, y, w, h, 0.5);
      ctx.restore();

      // 橫掃中的 8 FPS 耀眼金白光柱
      if (splitX < x + w + 12) {
        ctx.fillStyle = 'rgba(255, 250, 180, 0.85)';
        ctx.fillRect(splitX - 6, y, 12, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(splitX - 2, y, 4, h);
      }
      // 綻放花瓣與光點
      for (let i = 0; i < 18; i++) {
        const px = x + ((i * 29 + frame * 5) % Math.max(20, splitX - x));
        const py = y + ((i * 19 + frame * 3) % h);
        ctx.fillStyle = i % 3 === 0 ? '#ff9ec7' : i % 3 === 1 ? '#fff799' : '#9eff9e';
        ctx.fillRect(px, py, 3, 3);
      }
    } else {
      // Act 4：陽光綠地重建家園 ＋ 主標題 Brave Justice 閃耀點題！
      const p = (t8 - 45) / 15;
      this._drawPannedImage(ctx, 'ending_b_rebuilt', x, y, w, h, p, 1.07, -1);
      for (let i = 0; i < 14; i++) {
        const px = x + ((i * 37 + frame * 3) % w);
        const py = y + ((i * 23 + frame * 2) % h);
        ctx.fillStyle = '#fffbe0';
        ctx.fillRect(px, py, 2, 2);
      }
      const logo = getAsset('title_logo');
      if (logo && p > 0.25) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (p - 0.25) * 2.2);
        drawContainImage(ctx, logo, x + 64, y + 12, 212, 86);
        ctx.restore();
      }
    }
  }

  _renderEndingCStage(ctx, frame, t8, x, y, w, h) {
    if (t8 < 20) {
      // Act 1：二輪無雙爆笑蒙太奇 — 輪流秒殺第 1～5 關 Boss（頭頂跳動「？」與冷汗）
      const bossIdx = Math.min(4, Math.floor(t8 / 4));
      const stage = STAGES[bossIdx];
      const roomImg = getAsset(`boss_room:${stage.id}`);
      if (roomImg) drawCoverImage(ctx, roomImg, x, y, w, h, 0.5);
      ctx.fillStyle = 'rgba(10, 10, 26, 0.22)';
      ctx.fillRect(x, y, w, h);

      const shakeX = frame % 2 === 0 ? -4 : 4;
      drawBossSprite(ctx, stage.boss.id, x + w / 2 + shakeX, y + h * 0.6, 134, t8, {
        hitFlash: frame % 8 === 0,
      });

      // 8 FPS 漫畫問號「？」與藍色大冷汗
      const hop = (frame % 4) * 2;
      drawPixelText(ctx, '?!', x + w / 2 - 58, y + 48 - hop, { size: 22, color: '#ffe84d', align: 'center' });
      drawPixelText(ctx, '💧', x + w / 2 + 58, y + 52 + hop, { size: 18, color: '#70d6ff', align: 'center' });
      drawSfcWindow(ctx, x + 22, y + 14, w - 44, 28, { fillTop: '#2c1540', fillBot: '#12081c', alpha: 0.9 });
      drawPixelText(ctx, `一刀秒殺！${stage.boss.name}`, x + w / 2, y + 21, {
        size: 12,
        color: '#ffe878',
        align: 'center',
      });
    } else if (t8 < 40) {
      // Act 2：魔界之神與暗影酒場三巨頭狂歡舉杯
      const p = (t8 - 20) / 20;
      this._drawPannedImage(ctx, 'ending_c_tavern_party', x, y, w, h, p, 1.08, 1);
      for (let i = 0; i < 10; i++) {
        const px = x + ((i * 43 + frame * 4) % w);
        const py = y + h - ((i * 31 + frame * 6) % h);
        ctx.fillStyle = i % 2 === 0 ? '#ffe878' : '#ff9ee8';
        ctx.fillRect(px, py, 3, 3);
      }
    } else {
      // Act 3：新魔王宮露台悠閒喝魔藥茶 ＋ NG+ COMPLETE 匾額
      const p = (t8 - 40) / 20;
      this._drawPannedImage(ctx, 'ending_c_teatime', x, y, w, h, p, 1.07, -1);
      for (let i = 0; i < 12; i++) {
        const px = x + ((i * 37 + frame * 3) % w);
        const py = y + ((i * 23 + frame * 2) % h);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffe8a8';
        ctx.fillRect(px, py, 3, 3);
      }
      if (p > 0.35) {
        drawSfcWindow(ctx, x + 36, y + 18, w - 72, 34, {
          fillTop: '#3c290a',
          fillBot: '#1c1204',
          highlight: true,
          alpha: 0.94,
        });
        drawPixelText(ctx, '★ BRAVE JUSTICE — NG+ COMPLETE! ★', x + w / 2, y + 27, {
          size: 12,
          color: '#ffe866',
          align: 'center',
        });
      }
    }
  }

  _renderDemonGodModal(ctx, t) {
    ctx.fillStyle = 'rgba(5, 4, 14, 0.8)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 魔界之神穿越主對話框
    drawSfcWindow(ctx, 14, 108, 332, 334, {
      fillTop: '#241042',
      fillBot: '#0c051a',
      highlight: true,
      alpha: 0.97,
    });

    // 魔界之神光環徽章
    const pulse = 0.7 + 0.3 * Math.sin(t * 4);
    ctx.save();
    ctx.fillStyle = `rgba(176, 102, 255, ${(0.32 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(SCREEN_W / 2, 128, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPixelText(ctx, '✦ 魔界之神 ✦', SCREEN_W / 2, 122, { size: 15, color: '#ffe675', align: 'center' });
    // 嚴格依企劃書 9.2 定案台詞
    const godLines = [
      { text: '「你終於打敗可惡的勇者了，', color: '#f4e8ff' },
      { text: '可是他害你那麼辛苦，你真的甘心嗎？', color: '#f4e8ff' },
      { text: '魔界之神給你一次機會，', color: '#d4e6ff' },
      { text: '直接讓你穿越回去你最開始的時候，', color: '#d4e6ff' },
      { text: '讓你狠狠的報仇！」', color: '#ffe896' },
    ];
    godLines.forEach((ln, idx) => {
      drawPixelText(ctx, ln.text, SCREEN_W / 2, 150 + idx * 24, {
        size: 12,
        color: ln.color,
        align: 'center',
        bold: idx === 0 || idx === 4,
      });
    });

    drawPixelText(ctx, '（僅保留主角等級／職業／裝備，酒館與關卡重置）', SCREEN_W / 2, 276, {
      size: 11,
      color: '#9ea8cf',
      align: 'center',
      bold: false,
    });

    // ★ 嚴格依企劃書：兩個「同等大小」按鈕（左：鮮豔黃底「我要回去」 vs 右：一般色底「能打敗勇者，我已經滿足了」）
    const btnW = 148;
    const btnH = 62;
    const btnY = 312;
    const leftX = 26;
    const rightX = 186;

    // 左按鈕（鮮豔黃底誘惑按鈕）
    drawYellowTemptButton(ctx, leftX, btnY, btnW, btnH, '我要回去', this.godCursor === 0);
    drawPixelText(ctx, '開啟第二輪 NG+', leftX + btnW / 2, btnY + 42, {
      size: 10,
      color: '#4a2600',
      shadow: null,
      align: 'center',
      bold: false,
    });

    // 右按鈕（完全相同寬高 148×62 的一般深藍底按鈕）
    const rightSel = this.godCursor === 1;
    drawSfcWindow(ctx, rightX, btnY, btnW, btnH, {
      fillTop: rightSel ? '#243c6e' : '#131d3b',
      fillBot: rightSel ? '#111d38' : '#090e1f',
      highlight: rightSel,
      alpha: 0.98,
    });
    drawPixelText(ctx, '能打敗勇者，', rightX + btnW / 2, btnY + 14, {
      size: 12,
      color: rightSel ? '#fff2a6' : '#d5e0ff',
      align: 'center',
      bold: rightSel,
    });
    drawPixelText(ctx, '我已經滿足了', rightX + btnW / 2, btnY + 34, {
      size: 12,
      color: rightSel ? '#fff2a6' : '#d5e0ff',
      align: 'center',
      bold: rightSel,
    });

    drawPixelText(ctx, '◀▶ 選擇命運　A 決定', SCREEN_W / 2, 404, {
      size: 12,
      color: '#9ee8ff',
      align: 'center',
      bold: false,
    });
  }

  render(ctx, t) {
    // 嚴格量化為 8 FPS（每秒 8 格）！
    const frame = Math.floor(this.elapsed * 8);
    const t8 = frame / 8;
    const script = ENDING_SCRIPTS[this.endingType];
    const act = this._getCurrentAct(t8);

    ctx.fillStyle = '#060712';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 頂部破關標題條（含 8 FPS 計時碼）
    drawSfcWindow(ctx, 10, 8, 340, 28, { fillTop: '#1a1233', fillBot: '#090717' });
    drawPixelText(ctx, script.badge, 20, 15, { size: 12, color: '#ffe675' });
    const sec = Math.min(ENDING_DURATION, Math.floor(t8));
    drawPixelText(ctx, `8FPS ${String(sec).padStart(2, '0')}/60s`, 340, 15, {
      size: 11,
      color: '#9ee8ff',
      align: 'right',
      bold: false,
    });

    // 中央 8 FPS 主分鏡動畫舞台
    this._renderStage8Fps(ctx, frame, t8);

    // 下方經典 SFC 旁白字幕窗
    drawSfcWindow(ctx, 10, 302, 340, 146, { fillTop: '#111a3a', fillBot: '#070b1a', highlight: true });
    drawPixelText(ctx, act.title, 22, 316, { size: 13, color: '#ffe878' });
    act.lines.forEach((ln, idx) => {
      drawPixelText(ctx, ln, 22, 348 + idx * 28, {
        size: 13,
        color: '#f2f6ff',
        bold: false,
      });
    });

    // 最底部：8 FPS 捲動製作名單與操作提示
    drawSfcWindow(ctx, 10, 456, 340, 94, { fillTop: '#100c24', fillBot: '#060512' });
    const creditIdx = Math.floor((t8 / ENDING_DURATION) * script.credits.length) % script.credits.length;
    drawPixelText(ctx, script.credits[creditIdx], SCREEN_W / 2, 474, {
      size: 12,
      color: '#b8d8ff',
      align: 'center',
      bold: false,
    });

    // 進度條
    const ratio = Math.min(1, t8 / ENDING_DURATION);
    ctx.fillStyle = '#070812';
    ctx.fillRect(26, 502, 308, 6);
    ctx.fillStyle = this.endingType === 'true' ? '#63ff9c' : this.endingType === 'ngplus' ? '#ffe066' : '#a96bff';
    ctx.fillRect(26, 502, Math.round(308 * ratio), 6);

    const hint =
      this.phase === 'ngplus_done'
        ? '★ 二輪破關紀念！按 A 返回標題畫面 ★'
        : 'A 跳至下一幕　｜　B 跳過動畫進入結算';
    drawPixelText(ctx, hint, SCREEN_W / 2, 522, {
      size: 11,
      color: this.phase === 'ngplus_done' ? '#ffe866' : '#8f9dc2',
      align: 'center',
      bold: this.phase === 'ngplus_done',
    });

    if (this.phase === 'demon_god') {
      this._renderDemonGodModal(ctx, t);
    }
  }
}
