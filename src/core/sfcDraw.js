// SFC 16-bit 基礎繪圖工具：3/4 滿版邏輯座標（360×560 @3x = 1080×1680）、雙層 DQ/FF 視窗邊框、iOS 1:1 實體像素超銳利文字與鮮豔黃底誘惑按鈕

export const SCREEN_W = 360;
export const SCREEN_H = 560;
export const RENDER_SCALE = 3; // 完美填滿 iPhone 16 上方 3/4 主畫面（實體畫布 1080×1680 px @3x），絕不留浪費空間的黑邊

export function drawSfcWindow(ctx, x, y, w, h, options = {}) {
  const {
    fillTop = '#101b3e',
    fillBot = '#070b1c',
    outerBorder = '#05070f',
    frameLight = '#f4f7ff',
    frameShadow = '#6c7ba8',
    highlight = false,
    alpha = 0.91,
  } = options;

  ctx.save();

  // 外層黑描邊
  ctx.fillStyle = outerBorder;
  ctx.fillRect(x, y, w, h);

  // 內層漸層藍黑底（經典 SFC FF/DQ 視窗感，微透底層精緻場景）
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(x, y + 2, x, y + h - 2);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBot);
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.globalAlpha = 1;

  // 雙層像素白金框（2px 清晰 SFC 邊線）
  const light = highlight ? '#ffe36e' : frameLight;
  const shadow = highlight ? '#c48d1a' : frameShadow;

  ctx.fillStyle = light;
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillRect(x + 1, y + 1, 2, h - 2);
  ctx.fillRect(x + 2, y + h - 3, w - 3, 2);
  ctx.fillRect(x + w - 3, y + 2, 2, h - 3);

  ctx.fillStyle = shadow;
  ctx.fillRect(x + 3, y + 3, w - 6, 1);
  ctx.fillRect(x + 3, y + 3, 1, h - 6);
  ctx.fillRect(x + 4, y + h - 4, w - 8, 1);
  ctx.fillRect(x + w - 4, y + 4, 1, h - 8);

  // 四角復古釘點裝飾
  ctx.fillStyle = light;
  ctx.fillRect(x + 3, y + 3, 3, 3);
  ctx.fillRect(x + w - 6, y + 3, 3, 3);
  ctx.fillRect(x + 3, y + h - 6, 3, 3);
  ctx.fillRect(x + w - 6, y + h - 6, 3, 3);

  ctx.restore();
}

export function drawPixelText(ctx, text, x, y, options = {}) {
  const {
    size = 14,
    color = '#f5f8ff',
    shadow = '#070912',
    align = 'left',
    bold = true,
  } = options;

  ctx.save();
  // 徹底根治 iOS WKWebView / Safari 在 ctx.scale 矩陣下以小字快取再拉伸導致模糊的 Bug（嚴格保留 1:1 實體像素繪字機制！）：
  // 切回 1:1 實體像素座標，直接以真實像素字級 (size * RENDER_SCALE) 向量繪製！
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const realSize = Math.round(size * RENDER_SCALE);
  const weight = bold ? '700' : '600';
  ctx.font = `${weight} ${realSize}px "PingFang TC", "Hiragino Sans TC", "Noto Sans TC", "Microsoft JhengHei", -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  const rx = Math.round(x * RENDER_SCALE);
  const ry = Math.round(y * RENDER_SCALE);
  const shOff = Math.max(2, Math.round(RENDER_SCALE * 0.85));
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

  const grad = ctx.createLinearGradient(x, y + 2, x, y + h - 2);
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
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  const fontSize = h >= 34 ? 15 : 13;
  drawPixelText(ctx, label, x + w / 2, y + Math.round((h - fontSize) / 2) - 1, {
    size: fontSize,
    color: '#221300',
    shadow: '#fff4a3',
    align: 'center',
  });
}

// 經典 SFC 網點抖動背景條紋（僅作素材載入前之過渡底色）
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
