// SFC 16-bit 魔族角色立繪與魔族城鎮四大場景正式圖片渲染器（DQ V/VI × FF V/VI 品質標準）

import { SCREEN_W, SCREEN_H, drawDitherBand } from './sfcDraw.js';
import { getAsset, drawCoverImage } from './assets.js';

// 繪製 SFC 16-bit 魔族角色精緻立繪（支援任意方形尺寸，含雙層復古金銀像素框）
export function drawDemonPortrait(ctx, jobId, x, y, size = 84, options = {}) {
  const { highlight = false } = options;
  const rx = Math.round(x);
  const ry = Math.round(y);
  const sz = Math.round(size);

  ctx.save();

  // 外框黑底與復古金屬邊框
  ctx.fillStyle = '#05070f';
  ctx.fillRect(rx, ry, sz, sz);
  ctx.fillStyle = highlight ? '#ffe36e' : '#c8d4f0';
  ctx.fillRect(rx + 1, ry + 1, sz - 2, sz - 2);
  ctx.fillStyle = '#120b24';
  ctx.fillRect(rx + 3, ry + 3, sz - 6, sz - 6);

  const img = getAsset(`portrait:${jobId}`) || getAsset('portrait:demon_heir');
  if (img) {
    drawCoverImage(ctx, img, rx + 3, ry + 3, sz - 6, sz - 6, 0.35);
  } else {
    // 圖片載入中短暫過渡底紋
    drawDitherBand(ctx, rx + 3, ry + 3, sz - 6, sz - 6, '#1a1033', '#2a184a');
  }

  // 內側立體暗角邊線，讓立繪完美融入 SFC 視窗
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 3.5, ry + 3.5, sz - 7, sz - 7);

  ctx.restore();
}

// 繪製滿版 3/4 魔族場景背景（帶細微動態光點與下半部選單易讀漸層暗幕）
function drawSceneBackdrop(ctx, assetKey, t, options = {}) {
  const {
    fallbackTop = '#140a29',
    fallbackBot = '#090614',
    bottomShadeStart = 0.44,
    bottomShadeAlpha = 0.72,
    wispColorA = '#a96bff',
    wispColorB = '#ff6b9a',
  } = options;

  const img = getAsset(assetKey);
  if (img) {
    drawCoverImage(ctx, img, 0, 0, SCREEN_W, SCREEN_H, 0.35);
  } else {
    drawDitherBand(ctx, 0, 0, SCREEN_W, Math.round(SCREEN_H * 0.5), fallbackTop, fallbackBot);
    ctx.fillStyle = fallbackBot;
    ctx.fillRect(0, Math.round(SCREEN_H * 0.5), SCREEN_W, Math.round(SCREEN_H * 0.5));
  }

  // 下半部自然柔和暗幕：保持上半 SFC 場景 100% 明亮華麗，下半 DQ 選單高對比好讀
  const shadeY = Math.round(SCREEN_H * bottomShadeStart);
  const grad = ctx.createLinearGradient(0, shadeY, 0, SCREEN_H);
  grad.addColorStop(0, 'rgba(6, 5, 16, 0)');
  grad.addColorStop(0.28, `rgba(6, 5, 16, ${(bottomShadeAlpha * 0.65).toFixed(2)})`);
  grad.addColorStop(1, `rgba(5, 4, 13, ${bottomShadeAlpha.toFixed(2)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, shadeY, SCREEN_W, SCREEN_H - shadeY);

  // 細微 16-bit 魔界靈火／火星點綴（讓靜態畫布擁有 SFC 實機活潑氛圍）
  for (let i = 0; i < 6; i++) {
    const px = Math.round(((i * 63 + Math.sin(t * 1.1 + i * 1.9) * 18) + SCREEN_W) % SCREEN_W);
    const py = Math.round(48 + ((i * 37 + Math.cos(t * 1.4 + i * 1.3) * 16) % 180));
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.8 + i));
    ctx.save();
    ctx.globalAlpha = pulse * 0.75;
    ctx.fillStyle = i % 2 === 0 ? wispColorA : wispColorB;
    ctx.fillRect(px, py, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 1, py + 1, 1, 1);
    ctx.restore();
  }
}

export function drawDemonTownBackdrop(ctx, t) {
  drawSceneBackdrop(ctx, 'town_hub', t, {
    fallbackTop: '#1a0c36',
    fallbackBot: '#0d0718',
    bottomShadeStart: 0.42,
    bottomShadeAlpha: 0.76,
    wispColorA: '#7effd4',
    wispColorB: '#ff6b9a',
  });
}

export function drawTavernInterior(ctx, t) {
  drawSceneBackdrop(ctx, 'tavern_interior', t, {
    fallbackTop: '#261326',
    fallbackBot: '#0e0712',
    bottomShadeStart: 0.36,
    bottomShadeAlpha: 0.78,
    wispColorA: '#63ff9c',
    wispColorB: '#ffcf5c',
  });
}

export function drawShopInterior(ctx, t) {
  drawSceneBackdrop(ctx, 'shop_interior', t, {
    fallbackTop: '#2d101c',
    fallbackBot: '#0f060b',
    bottomShadeStart: 0.35,
    bottomShadeAlpha: 0.78,
    wispColorA: '#ff6b4a',
    wispColorB: '#ffe066',
  });
}

export function drawChurchInterior(ctx, t) {
  drawSceneBackdrop(ctx, 'church_interior', t, {
    fallbackTop: '#160d30',
    fallbackBot: '#080514',
    bottomShadeStart: 0.36,
    bottomShadeAlpha: 0.78,
    wispColorA: '#8ef5ff',
    wispColorB: '#c58cff',
  });
}
