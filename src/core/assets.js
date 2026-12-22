// SFC 16-bit 正式美術資產預載與快取管理器（支援本機／GitHub Pages 相對路徑，以及單檔離線 HTML 內嵌 Data URI）

export const ASSET_MANIFEST = {
  // A. 標題與 POP Logo
  title_bg_demon: './assets/images/ui/title_bg_demon.webp',
  title_bg_true_end: './assets/images/ui/title_bg_true_end.webp',
  title_logo: './assets/images/ui/title_logo_brave_justice.png',

  // B. 100% 魔族據點與三大建築室內場景
  town_hub: './assets/images/town/town_hub.webp',
  tavern_interior: './assets/images/town/tavern_interior.webp',
  shop_interior: './assets/images/town/shop_interior.webp',
  church_interior: './assets/images/town/church_interior.webp',

  // C. 我方全 27 種魔族職業 SFC 精緻立繪
  // 主角 6 職
  'portrait:demon_heir': './assets/images/portraits/demon_heir.webp',
  'portrait:demon_blade': './assets/images/portraits/demon_blade.webp',
  'portrait:abyssal_warlock': './assets/images/portraits/abyssal_warlock.webp',
  'portrait:destroyer_fiend': './assets/images/portraits/destroyer_fiend.webp',
  'portrait:void_archfiend': './assets/images/portraits/void_archfiend.webp',
  'portrait:lord_of_demon_realm': './assets/images/portraits/lord_of_demon_realm.webp',

  // 下級魔族同伴 6 職
  'portrait:skeleton_soldier': './assets/images/portraits/skeleton_soldier.webp',
  'portrait:goblin_rogue': './assets/images/portraits/goblin_rogue.webp',
  'portrait:imp': './assets/images/portraits/imp.webp',
  'portrait:ghost_mage': './assets/images/portraits/ghost_mage.webp',
  'portrait:heal_slime': './assets/images/portraits/heal_slime.webp',
  'portrait:night_bat': './assets/images/portraits/night_bat.webp',

  // 中級魔族同伴 6 職
  'portrait:armored_orc': './assets/images/portraits/armored_orc.webp',
  'portrait:shadow_wolf': './assets/images/portraits/shadow_wolf.webp',
  'portrait:flame_fiend': './assets/images/portraits/flame_fiend.webp',
  'portrait:necromancer': './assets/images/portraits/necromancer.webp',
  'portrait:alchemist_slime': './assets/images/portraits/alchemist_slime.webp',
  'portrait:succubus': './assets/images/portraits/succubus.webp',

  // 一般上級 6 職
  'portrait:gargoyle_warlord': './assets/images/portraits/gargoyle_warlord.webp',
  'portrait:crimson_reaper': './assets/images/portraits/crimson_reaper.webp',
  'portrait:archdemon': './assets/images/portraits/archdemon.webp',
  'portrait:abyssal_lich': './assets/images/portraits/abyssal_lich.webp',
  'portrait:abyssal_priest': './assets/images/portraits/abyssal_priest.webp',
  'portrait:nightmare_queen': './assets/images/portraits/nightmare_queen.webp',

  // 3 大複合型隱藏上級
  'portrait:demon_dragon_knight': './assets/images/portraits/demon_dragon_knight.webp',
  'portrait:netherworld_sage': './assets/images/portraits/netherworld_sage.webp',
  'portrait:abyssal_paladin': './assets/images/portraits/abyssal_paladin.webp',
};

const imageCache = new Map();
let preloadStarted = false;
let loadedCount = 0;
const totalCount = Object.keys(ASSET_MANIFEST).length;

export function preloadAllAssets() {
  if (preloadStarted) return;
  preloadStarted = true;
  const inlineMap = (typeof window !== 'undefined' && window.__INLINE_ASSETS__) || {};

  for (const [key, defaultSrc] of Object.entries(ASSET_MANIFEST)) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loadedCount += 1;
    };
    img.onerror = () => {
      loadedCount += 1;
    };
    img.src = inlineMap[key] || defaultSrc;
    imageCache.set(key, img);
  }
}

export function getAsset(key) {
  if (!preloadStarted) preloadAllAssets();
  const img = imageCache.get(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function getAssetLoadProgress() {
  return { loaded: loadedCount, total: totalCount };
}

// 等比裁切滿版繪製（保留完整 SFC 點陣銳利質感，不變形拉伸）
export function drawCoverImage(ctx, img, x, y, w, h, alignY = 0.5) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return false;
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) * alignY;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
  return true;
}

// 等比完整納入指定矩形（專給透明去背 Logo 使用）
export function drawContainImage(ctx, img, x, y, w, h) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return false;
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = w / h;
  let dw = w;
  let dh = h;
  if (srcRatio > dstRatio) {
    dh = w / srcRatio;
  } else {
    dw = h * srcRatio;
  }
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
  return true;
}
