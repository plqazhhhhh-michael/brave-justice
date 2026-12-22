// SFC 16-bit 基礎繪圖工具：雙層 DQ/FF 視窗邊框、點陣陰影文字、網點漸層與鮮豔黃底誘惑按鈕

export const SCREEN_W = 240;
export const SCREEN_H = 270;
export const RENDER_SCALE = 5; // 以 iPhone 16 標準（393×852 pt / 1179×2556 px @3x）打造 1200×1350 整數 5x 超採樣畫布：點陣無縫、繁體中文字超銳利

export function drawSfcWindow(ctx, x, y, w, h, options = {}) {
  const {
    fillTop = '#101b3e',
    fillBot = '#070b1c',
    outerBorder = '#05070f',
    frameLight = '#f4f7ff',
    frameShadow = '#6c7ba8',
    highlight = false,
  } = options;

  // 外層黑描邊
  ctx.fillStyle = outerBorder;
  ctx.fillRect(x, y, w, h);

  // 內層漸層藍黑底（經典 SFC FF/DQ 視窗感）
  const grad = ctx.createLinearGradient(x, y + 2, x, y + h - 2);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBot);
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  // 雙層像素白金框
  const light = highlight ? '#ffe36e' : frameLight;
  const shadow = highlight ? '#c48d1a' : frameShadow;

  ctx.fillStyle = light;
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillRect(x + 1, y + 1, 1, h - 2);
  ctx.fillRect(x + 2, y + h - 2, w - 3, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 3);

  ctx.fillStyle = shadow;
  ctx.fillRect(x + 2, y + 2, w - 4, 1);
  ctx.fillRect(x + 2, y + 2, 1, h - 4);
  ctx.fillRect(x + 3, y + h - 3, w - 6, 1);
  ctx.fillRect(x + w - 3, y + 3, 1, h - 6);

  // 四角釘點裝飾
  ctx.fillStyle = light;
  ctx.fillRect(x + 2, y + 2, 2, 2);
  ctx.fillRect(x + w - 4, y + 2, 2, 2);
  ctx.fillRect(x + 2, y + h - 4, 2, 2);
  ctx.fillRect(x + w - 4, y + h - 4, 2, 2);
}

export function drawPixelText(ctx, text, x, y, options = {}) {
  const {
    size = 11,
    color = '#f5f8ff',
    shadow = '#070912',
    align = 'left',
    bold = true,
  } = options;

  ctx.save();
  // 徹底根治 iOS WKWebView / Safari 在 ctx.scale 矩陣下以小字快取再拉伸導致模糊的 Bug：
  // 切回 1:1 實體像素座標，直接以真實像素字級 (size * RENDER_SCALE) 向量繪製！
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const realSize = Math.round(size * RENDER_SCALE);
  const weight = bold ? '700' : '600';
  ctx.font = `${weight} ${realSize}px "PingFang TC", "Hiragino Sans TC", "Noto Sans TC", "Microsoft JhengHei", -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  const rx = Math.round(x * RENDER_SCALE);
  const ry = Math.round(y * RENDER_SCALE);
  const shOff = Math.max(2, Math.round(RENDER_SCALE * 0.75));
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(text, rx + shOff, ry + shOff);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
  ctx.restore();
}

export function drawYellowTemptButton(ctx, x, y, w, h, label, selected = false) {
  ctx.fillStyle = '#1b1102';
  ctx.fillRect(x, y, w, h);

  const grad = ctx.createLinearGradient(x, y + 1, x, y + h - 1);
  grad.addColorStop(0, selected ? '#fff08a' : '#ffda47');
  grad.addColorStop(1, selected ? '#f2b718' : '#d6970a');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  ctx.fillStyle = '#fff9c4';
  ctx.fillRect(x + 2, y + 2, w - 4, 2);
  ctx.fillStyle = '#8f5d00';
  ctx.fillRect(x + 2, y + h - 4, w - 4, 2);

  if (selected) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  drawPixelText(ctx, label, x + w / 2, y + (h - 12) / 2, {
    size: 12,
    color: '#221300',
    shadow: '#fff4a3',
    align: 'center',
  });
}

// 經典 SFC 網點抖動背景條紋（營造 16-bit 漸層質感）
export function drawDitherBand(ctx, x, y, w, h, colorA, colorB) {
  ctx.fillStyle = colorA;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colorB;
  for (let py = y; py < y + h; py += 2) {
    const offset = ((py - y) / 2) % 2 === 0 ? 0 : 2;
    for (let px = x + offset; px < x + w; px += 4) {
      ctx.fillRect(px, py, 2, 1);
    }
  }
}
