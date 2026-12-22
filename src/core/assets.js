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

  // D. 6 間專屬固定 Boss 房背景（Google Flow SFC 16-bit）
  'boss_room:1': './assets/images/boss_rooms/boss_room_1.webp',
  'boss_room:2': './assets/images/boss_rooms/boss_room_2.webp',
  'boss_room:3': './assets/images/boss_rooms/boss_room_3.webp',
  'boss_room:4': './assets/images/boss_rooms/boss_room_4.webp',
  'boss_room:5': './assets/images/boss_rooms/boss_room_5.webp',
  'boss_room:6': './assets/images/boss_rooms/boss_room_6.webp',

  // E. 7 位大型固定人類 Boss 正面立繪（含傳說勇者／隱藏初代勇者）
  'boss:boss_stage_1': './assets/images/bosses/boss_stage_1.webp',
  'boss:boss_stage_2': './assets/images/bosses/boss_stage_2.webp',
  'boss:boss_stage_3': './assets/images/bosses/boss_stage_3.webp',
  'boss:boss_stage_4': './assets/images/bosses/boss_stage_4.webp',
  'boss:boss_stage_5': './assets/images/bosses/boss_stage_5.webp',
  'boss:boss_legendary_hero': './assets/images/bosses/boss_legendary_hero.webp',
  'boss:boss_first_hero': './assets/images/bosses/boss_first_hero.webp',

  // F. 28 種人類敵方職業正面點陣立繪（下級 10／中級 10／上級 8）
  'enemy:freelancer': './assets/images/enemies/freelancer.webp',
  'enemy:warrior': './assets/images/enemies/warrior.webp',
  'enemy:monk': './assets/images/enemies/monk.webp',
  'enemy:thief': './assets/images/enemies/thief.webp',
  'enemy:archer': './assets/images/enemies/archer.webp',
  'enemy:black_mage': './assets/images/enemies/black_mage.webp',
  'enemy:white_mage': './assets/images/enemies/white_mage.webp',
  'enemy:merchant': './assets/images/enemies/merchant.webp',
  'enemy:gadabout': './assets/images/enemies/gadabout.webp',
  'enemy:bard': './assets/images/enemies/bard.webp',
  'enemy:knight': './assets/images/enemies/knight.webp',
  'enemy:berserker': './assets/images/enemies/berserker.webp',
  'enemy:red_mage': './assets/images/enemies/red_mage.webp',
  'enemy:pirate': './assets/images/enemies/pirate.webp',
  'enemy:ninja': './assets/images/enemies/ninja.webp',
  'enemy:beastmaster': './assets/images/enemies/beastmaster.webp',
  'enemy:time_mage': './assets/images/enemies/time_mage.webp',
  'enemy:geomancer': './assets/images/enemies/geomancer.webp',
  'enemy:blue_mage': './assets/images/enemies/blue_mage.webp',
  'enemy:chemist': './assets/images/enemies/chemist.webp',
  'enemy:dragoon': './assets/images/enemies/dragoon.webp',
  'enemy:samurai': './assets/images/enemies/samurai.webp',
  'enemy:dark_knight': './assets/images/enemies/dark_knight.webp',
  'enemy:summoner': './assets/images/enemies/summoner.webp',
  'enemy:sage': './assets/images/enemies/sage.webp',
  'enemy:superstar': './assets/images/enemies/superstar.webp',
  'enemy:paladin': './assets/images/enemies/paladin.webp',
  'enemy:assassin': './assets/images/enemies/assassin.webp',

  // G. 第六階段三套 SFC 8 FPS 破關動畫專用分鏡插畫（Google Flow）
  ending_a_march: './assets/images/endings/ending_a_march.webp',
  ending_a_throne: './assets/images/endings/ending_a_throne.webp',
  ending_b_truth: './assets/images/endings/ending_b_truth.webp',
  ending_b_rebuilt: './assets/images/endings/ending_b_rebuilt.webp',
  ending_c_tavern_party: './assets/images/endings/ending_c_tavern_party.webp',
  ending_c_teatime: './assets/images/endings/ending_c_teatime.webp',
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
