// 開機標題前專屬引導頁：iOS Safari PWA 安裝遊戲說明（深藍底＋黃白清晰點陣字＋明顯「開始遊戲吧!!」按鈕）
// 支援直接點擊畫面按鈕或按下方 A 確定鍵進入標題畫面並解鎖 16-bit 音訊

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';

const START_BTN = { x: 46, y: 472, w: 268, h: 48 };

export class InstallGuideScene {
  constructor(app) {
    this.app = app;
  }

  onEnter() {
    // 等待玩家按「開始遊戲吧!!」或點擊畫面後再進入標題並解鎖音訊
  }

  _enterTitle() {
    this.app.audio?.unlock();
    this.app.audio?.playSfx('confirm');
    this.app.setScene('title');
  }

  handleCommand(key) {
    if (key === 'CONFIRM') {
      this._enterTitle();
    }
  }

  handleCanvasTap(lx, ly) {
    // 點擊明顯的「開始遊戲吧!!」黃色大按鈕即可進入標題畫面
    if (
      lx >= START_BTN.x - 8 &&
      lx <= START_BTN.x + START_BTN.w + 8 &&
      ly >= START_BTN.y - 8 &&
      ly <= START_BTN.y + START_BTN.h + 8
    ) {
      this._enterTitle();
    }
  }

  update() {}

  render(ctx, t) {
    // 1. 經典 SFC 深藍漸層背景（與全遊戲 DQ/FF 視窗完全統一）
    const bg = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    bg.addColorStop(0, '#0f1b42');
    bg.addColorStop(0.55, '#0a122e');
    bg.addColorStop(1, '#060a1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 2. 頂部主標題窗（黃色醒目大字 ＋ 頂部清楚分流提示）
    drawSfcWindow(ctx, 12, 14, 336, 66, {
      fillTop: '#162657',
      fillBot: '#0a1230',
      highlight: true,
      alpha: 0.96,
    });
    drawPixelText(ctx, '安裝遊戲說明（PWA）', SCREEN_W / 2, 23, {
      size: 16,
      color: '#ffe666',
      align: 'center',
    });
    drawPixelText(ctx, 'iOS 用戶請依照以下方法安裝，其餘用戶可直接開始', SCREEN_W / 2, 50, {
      size: 11,
      color: '#ffffff',
      align: 'center',
      bold: false,
    });

    // 3. 什麼是 PWA（白話兩行讓玩家立刻懂自己正在把遊戲裝進手機）
    drawSfcWindow(ctx, 12, 88, 336, 76, {
      fillTop: '#111e47',
      fillBot: '#091029',
      alpha: 0.95,
    });
    drawPixelText(ctx, '★ 什麼是 PWA 網頁安裝？', 24, 99, {
      size: 13,
      color: '#ffe666',
    });
    drawPixelText(ctx, '不用透過 App Store、也不佔手機容量！', 24, 122, {
      size: 12,
      color: '#f5f8ff',
      bold: false,
    });
    drawPixelText(ctx, '加入桌面後就像正式 App 全螢幕暢玩！', 24, 142, {
      size: 12,
      color: '#f5f8ff',
      bold: false,
    });

    // 4. Safari 4 步驟安裝教學（簡明條列、字大清楚不擁擠）
    drawSfcWindow(ctx, 12, 174, 336, 232, {
      fillTop: '#101c42',
      fillBot: '#080e24',
      alpha: 0.96,
    });
    drawPixelText(ctx, '【iPhone 安裝步驟】', 24, 186, {
      size: 14,
      color: '#ffe666',
    });

    const steps = [
      {
        num: 'STEP 1',
        main: '使用 iPhone 內建「Safari」開啟本頁',
        sub: '（若從 LINE 開啟，請先點右下改用 Safari）',
      },
      {
        num: 'STEP 2',
        main: '點底部工具列中央的「分享」按鈕（⬆）',
        sub: '（方框中間有一個向上箭頭的圖示）',
      },
      {
        num: 'STEP 3',
        main: '往下滑點選「加入主畫面」→ 按「新增」',
        sub: '（桌面就會出現《Brave Justice》圖示）',
      },
      {
        num: 'STEP 4',
        main: '從手機桌面開啟圖示，全螢幕暢玩！',
        sub: '（存檔自動保留，再也不被網址列擋住）',
      },
    ];

    steps.forEach((st, idx) => {
      const y = 212 + idx * 46;
      // 步驟黃色標籤膠囊
      ctx.fillStyle = '#ffe159';
      ctx.fillRect(24, y + 1, 52, 16);
      drawPixelText(ctx, st.num, 50, y + 3, {
        size: 10,
        color: '#1b1102',
        shadow: null,
        align: 'center',
      });
      drawPixelText(ctx, st.main, 82, y, {
        size: 12,
        color: '#ffffff',
      });
      drawPixelText(ctx, st.sub, 82, y + 19, {
        size: 10,
        color: '#b7ccf5',
        bold: false,
      });
    });

    // 5. 電腦／Android 或想直接試玩之溫馨提示
    drawSfcWindow(ctx, 12, 412, 336, 46, {
      fillTop: '#131d42',
      fillBot: '#090e24',
      alpha: 0.94,
    });
    drawPixelText(ctx, '已安裝完成、或使用電腦／Android 的玩家，', SCREEN_W / 2, 421, {
      size: 11,
      color: '#d8e4ff',
      align: 'center',
      bold: false,
    });
    drawPixelText(ctx, '請直接點擊下方按鈕（或按 A 確定）立即開玩！', SCREEN_W / 2, 439, {
      size: 11,
      color: '#ffe88a',
      align: 'center',
      bold: false,
    });

    // 6. 下方明顯按鈕：[ 開始遊戲吧!! ]（微呼吸高光框，同時支援直點與 A 鍵）
    const pulse = Math.sin(t * 5) > 0;
    drawYellowTemptButton(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, '開始遊戲吧!!', true);
    if (pulse) {
      drawPixelText(ctx, '▶', START_BTN.x + 26, START_BTN.y + 15, {
        size: 16,
        color: '#221300',
        shadow: '#fff4a3',
      });
      drawPixelText(ctx, '◀', START_BTN.x + START_BTN.w - 26, START_BTN.y + 15, {
        size: 16,
        color: '#221300',
        shadow: '#fff4a3',
        align: 'right',
      });
    }

    drawPixelText(ctx, '可直接點按鈕，或按下方 A 確定鍵開始', SCREEN_W / 2, 530, {
      size: 11,
      color: '#9bb2e6',
      align: 'center',
      bold: false,
    });
  }
}
