// 第四階段美術與動畫引擎（4.1＋4.3）：
// 1. 敵方 28 種人類職業 SFC 16-bit 正面點陣（預留 Google Flow 正式圖片掛鉤）
// 2. 7 位大型固定人類 Boss 霸氣正面點陣（含傳說勇者／隱藏初代勇者）
// 3. 6 間致敬 FC/SFC 經典之專屬固定 Boss 房背景
// 4. 全套飛出技能／道具特效動畫（斬擊、火球、冰晶、落雷、暗影、聖光、治癒、異常）

import { getAsset, drawCoverImage, drawContainImage } from './assets.js';

// 28 種人類敵職專屬 SFC 配色與造型原型（辨識度十足：黑魔尖帽、白魔紅白兜帽、龍騎角盔、武士太刀、忍者面罩、聖騎金鎧等）
const ENEMY_STYLES = {
  freelancer: { primary: '#4f7fc4', secondary: '#c7a474', hair: '#754c29', skin: '#f5cfa8', weapon: 'sword', hat: 'bandana', accent: '#ffe169' },
  warrior: { primary: '#9e2b38', secondary: '#8992a8', hair: '#59331d', skin: '#f0c49b', weapon: 'sword', hat: 'helm', accent: '#ffcf5c' },
  monk: { primary: '#d96b27', secondary: '#f2e6cf', hair: '#2e221b', skin: '#e8b384', weapon: 'fist', hat: 'headband', accent: '#ff4242' },
  thief: { primary: '#2d8a5e', secondary: '#4f3a2a', hair: '#3b2b59', skin: '#f2caa4', weapon: 'dagger', hat: 'bandana', accent: '#75f2b3' },
  archer: { primary: '#3d7a3a', secondary: '#7a5230', hair: '#b8833e', skin: '#f7d4b2', weapon: 'bow', hat: 'feather', accent: '#ffe066' },
  black_mage: { primary: '#243a9c', secondary: '#141936', hair: '#12121a', skin: '#14141f', weapon: 'staff', hat: 'wizard_hat', accent: '#ffe84d', glowEye: '#fff066' },
  white_mage: { primary: '#f2f4fa', secondary: '#c92e40', hair: '#d9a45b', skin: '#fad8ba', weapon: 'staff', hat: 'hood', accent: '#ff5268' },
  merchant: { primary: '#386e75', secondary: '#d4a238', hair: '#4a3525', skin: '#f0c8a0', weapon: 'bag', hat: 'turban', accent: '#ffe875' },
  gadabout: { primary: '#c9408c', secondary: '#ffd24c', hair: '#ff8a5c', skin: '#fad6b8', weapon: 'wand', hat: 'jester', accent: '#70f2ff' },
  bard: { primary: '#5e45a8', secondary: '#e8c474', hair: '#e8c26b', skin: '#fae0c5', weapon: 'harp', hat: 'feather', accent: '#9cebff' },

  knight: { primary: '#4c75c4', secondary: '#cdd5e6', hair: '#6b482c', skin: '#f0c8a4', weapon: 'sword_shield', hat: 'knight_helm', accent: '#ffe169' },
  berserker: { primary: '#8c3420', secondary: '#6b533b', hair: '#b83c1c', skin: '#e3ac84', weapon: 'axe', hat: 'fur_helm', accent: '#ff9642' },
  red_mage: { primary: '#bd263b', secondary: '#f2ebe1', hair: '#3a2b42', skin: '#f7d2b2', weapon: 'rapier', hat: 'red_feather', accent: '#ffd659' },
  pirate: { primary: '#263859', secondary: '#b8323e', hair: '#2b201b', skin: '#e8b68e', weapon: 'cutlass', hat: 'tricorne', accent: '#ffd15c' },
  ninja: { primary: '#202438', secondary: '#6e2038', hair: '#151824', skin: '#f0c9a8', weapon: 'dual_dagger', hat: 'ninja_mask', accent: '#ff5277' },
  beastmaster: { primary: '#7a5230', secondary: '#3c6e3d', hair: '#8c4223', skin: '#ecc098', weapon: 'whip', hat: 'fur_helm', accent: '#ffcf5c' },
  time_mage: { primary: '#2b2369', secondary: '#e6c35c', hair: '#d8e0f5', skin: '#f7d8be', weapon: 'staff', hat: 'wizard_hat', accent: '#75e8ff' },
  geomancer: { primary: '#3d7d52', secondary: '#c7a454', hair: '#543b24', skin: '#f0c69e', weapon: 'bell', hat: 'hood', accent: '#a8ff75' },
  blue_mage: { primary: '#1e5aa8', secondary: '#96c4ff', hair: '#223354', skin: '#f2ccb0', weapon: 'sword', hat: 'visor_mask', accent: '#6beeff' },
  chemist: { primary: '#496e68', secondary: '#e8d8b5', hair: '#8c5e35', skin: '#f5d2b5', weapon: 'flask', hat: 'goggles', accent: '#63ff9c' },

  dragoon: { primary: '#344c99', secondary: '#80a6e8', hair: '#222b47', skin: '#f0ccb0', weapon: 'lance', hat: 'dragon_helm', accent: '#75f2ff' },
  samurai: { primary: '#9e1f2e', secondary: '#e6be53', hair: '#1d1c29', skin: '#f2ccb0', weapon: 'katana', hat: 'kabuto', accent: '#ffe878' },
  dark_knight: { primary: '#2a1d42', secondary: '#6e2246', hair: '#141021', skin: '#d8cce0', weapon: 'greatsword', hat: 'horn_helm', accent: '#ff4275' },
  summoner: { primary: '#227556', secondary: '#f2e8cf', hair: '#b85c35', skin: '#fadac0', weapon: 'staff', hat: 'summoner_horn', accent: '#ffe66d' },
  sage: { primary: '#3b2478', secondary: '#f0e8ff', hair: '#e8edf7', skin: '#f2d0b6', weapon: 'staff', hat: 'crown_hat', accent: '#80f5ff' },
  superstar: { primary: '#d9387a', secondary: '#ffe66d', hair: '#ffcf4d', skin: '#fce0c8', weapon: 'wand', hat: 'star_crown', accent: '#ffffff' },
  paladin: { primary: '#e6eaf5', secondary: '#d9aa3b', hair: '#d9b35b', skin: '#fae0c5', weapon: 'sword_shield', hat: 'paladin_helm', accent: '#fff4a8' },
  assassin: { primary: '#24172b', secondary: '#a81c38', hair: '#d4dce8', skin: '#edd0bc', weapon: 'dual_dagger', hat: 'hood_mask', accent: '#ff3b5c' },
};

const BOSS_STYLES = {
  boss_stage_1: { primary: '#5e6b85', secondary: '#2d3447', cape: '#8f2433', trim: '#ffd659', weapon: 'sword_shield', crown: 'iron_helm', aura: '#ff9e3b' },
  boss_stage_2: { primary: '#a8224a', secondary: '#f2e6d8', cape: '#6b1230', trim: '#ffe078', weapon: 'rapier', crown: 'rose_hat', aura: '#ff6b9a' },
  boss_stage_3: { primary: '#2c6b3d', secondary: '#7a5430', cape: '#1c4727', trim: '#d9ff70', weapon: 'bow', crown: 'ranger_hood', aura: '#9cf266' },
  boss_stage_4: { primary: '#d9a448', secondary: '#f5efe0', cape: '#2a4a8f', trim: '#fff280', weapon: 'staff', crown: 'pharaoh_crown', aura: '#ffe366' },
  boss_stage_5: { primary: '#3d66b5', secondary: '#d0e2f7', cape: '#1f366e', trim: '#85f2ff', weapon: 'lance', crown: 'dragon_helm', aura: '#75e8ff' },
  boss_legendary_hero: { primary: '#e8edf7', secondary: '#2c5bc4', cape: '#c9263c', trim: '#ffe66d', weapon: 'holy_sword', crown: 'hero_circlet', aura: '#fff08a' },
  boss_first_hero: { primary: '#f5f2e6', secondary: '#3a1b5c', cape: '#8f1433', trim: '#ffe866', weapon: 'twin_blade', crown: 'corrupt_crown', aura: '#ff5299' },
};

// 繪製 28 種人類敵職 SFC 16-bit 正面像素精細點陣（若未來補上 Google Flow 圖檔則自動切換）
export function drawEnemySprite(ctx, enemyId, cx, cy, size = 76, t = 0, options = {}) {
  const { hitFlash = false, shakeX = 0, alpha = 1 } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  const rx = Math.round(cx - size / 2 + shakeX);
  const ry = Math.round(cy - size / 2 + Math.sin(t * 3.5 + cx * 0.05) * 1.5);

  const img = getAsset(`enemy:${enemyId}`);
  if (img) {
    // 腳下接地接觸陰影，讓立繪自然站立在迷宮地板上
    ctx.fillStyle = 'rgba(5, 6, 16, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx + shakeX, ry + size - 6, size * 0.31, size * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (hitFlash) {
      ctx.filter = 'brightness(2.8) contrast(1.2)';
    }
    drawContainImage(ctx, img, rx, ry, size, size);
    ctx.restore();
    ctx.restore();
    return;
  }

  const st = ENEMY_STYLES[enemyId] || ENEMY_STYLES.warrior;
  const u = size / 24; // 24×24 SFC 精細像素網格
  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = hitFlash ? '#ffffff' : color;
    ctx.fillRect(Math.round(rx + gx * u), Math.round(ry + gy * u), Math.max(1, Math.round(gw * u)), Math.max(1, Math.round(gh * u)));
  };

  // 腳下陰影橢圓
  ctx.fillStyle = 'rgba(5, 6, 16, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx + shakeX, ry + size - 3, size * 0.34, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // 披風／背部裝飾
  px(5, 10, 14, 11, '#0c0d18');
  px(6, 11, 12, 9, st.secondary);

  // 雙腿與靴子
  px(8, 18, 3, 5, '#0c0d18');
  px(13, 18, 3, 5, '#0c0d18');
  px(8, 18, 3, 4, st.secondary);
  px(13, 18, 3, 4, st.secondary);
  px(7, 21, 4, 2, '#241c18');
  px(13, 21, 4, 2, '#241c18');

  // 軀幹鎧甲／法袍
  px(7, 10, 10, 9, '#0c0d18');
  px(8, 11, 8, 7, st.primary);
  px(10, 11, 4, 7, st.accent);
  px(6, 11, 2, 4, st.primary); // 左肩
  px(16, 11, 2, 4, st.primary); // 右肩
  px(8, 16, 8, 1, '#1a1410'); // 腰帶

  // 頭部與臉
  px(8, 4, 8, 7, '#0c0d18');
  px(9, 5, 6, 5, st.skin);
  px(9, 4, 6, 2, st.hair);

  // 雙眼
  px(10, 7, 1, 2, st.glowEye || '#12131f');
  px(13, 7, 1, 2, st.glowEye || '#12131f');

  // 職業專屬頭飾（高辨識度剪影！）
  if (st.hat === 'wizard_hat') {
    px(6, 4, 12, 2, st.primary);
    px(8, 2, 8, 2, st.primary);
    px(10, 0, 5, 2, st.primary);
    px(8, 4, 8, 1, st.accent);
  } else if (st.hat === 'hood' || st.hat === 'hood_mask') {
    px(7, 3, 10, 3, st.primary);
    px(7, 5, 2, 5, st.primary);
    px(15, 5, 2, 5, st.primary);
    px(9, 3, 6, 1, st.accent);
    if (st.hat === 'hood_mask') px(9, 8, 6, 2, st.secondary);
  } else if (st.hat === 'knight_helm' || st.hat === 'paladin_helm' || st.hat === 'helm') {
    px(8, 3, 8, 3, st.secondary);
    px(11, 1, 2, 3, st.accent); // 羽飾
    px(8, 6, 8, 1, '#1c2030');
  } else if (st.hat === 'dragon_helm' || st.hat === 'horn_helm' || st.hat === 'kabuto') {
    px(8, 3, 8, 3, st.primary);
    px(6, 1, 2, 3, st.accent);
    px(16, 1, 2, 3, st.accent);
    px(11, 2, 2, 2, '#ffffff');
  } else if (st.hat === 'red_feather' || st.hat === 'feather' || st.hat === 'tricorne') {
    px(6, 3, 12, 2, st.primary);
    px(8, 2, 8, 1, st.primary);
    px(15, 0, 3, 3, st.accent);
  } else if (st.hat === 'ninja_mask') {
    px(8, 4, 8, 6, st.primary);
    px(9, 6, 6, 2, st.skin);
    px(10, 6, 1, 1, '#12121a');
    px(13, 6, 1, 1, '#12121a');
    px(8, 5, 8, 1, st.accent);
  } else if (st.hat === 'crown_hat' || st.hat === 'star_crown') {
    px(8, 2, 8, 3, st.accent);
    px(8, 1, 2, 2, '#ffffff');
    px(11, 1, 2, 2, '#ffffff');
    px(14, 1, 2, 2, '#ffffff');
  } else if (st.hat === 'summoner_horn') {
    px(11, 1, 2, 4, st.accent);
    px(8, 4, 8, 2, st.primary);
  } else if (st.hat === 'jester') {
    px(6, 2, 4, 3, st.primary);
    px(14, 2, 4, 3, st.secondary);
    px(5, 4, 2, 2, st.accent);
    px(17, 4, 2, 2, st.accent);
  }

  // 職業專屬武器
  if (st.weapon === 'sword' || st.weapon === 'sword_shield' || st.weapon === 'greatsword' || st.weapon === 'katana' || st.weapon === 'rapier' || st.weapon === 'cutlass') {
    const bladeH = st.weapon === 'greatsword' ? 12 : 9;
    px(18, 14 - bladeH, 2, bladeH, '#e8f0ff');
    px(17, 14, 4, 1, st.accent);
    px(18, 15, 2, 3, '#5c3c24');
    if (st.weapon === 'sword_shield') {
      px(3, 11, 4, 6, st.secondary);
      px(4, 12, 2, 4, st.accent);
    }
  } else if (st.weapon === 'axe') {
    px(18, 5, 2, 13, '#6b4426');
    px(19, 6, 4, 5, '#cfd8eb');
    px(21, 7, 2, 3, '#ffffff');
  } else if (st.weapon === 'lance') {
    px(18, 1, 2, 19, '#7a5230');
    px(17, 0, 4, 4, '#e6f4ff');
  } else if (st.weapon === 'staff' || st.weapon === 'wand') {
    px(18, 4, 2, 15, '#784c28');
    px(17, 2, 4, 4, st.accent);
    px(18, 3, 2, 2, '#ffffff');
  } else if (st.weapon === 'bow') {
    px(18, 6, 2, 11, '#8c5a2b');
    px(19, 7, 2, 9, '#d9b578');
    px(17, 11, 4, 1, '#e8f0ff');
  } else if (st.weapon === 'dagger' || st.weapon === 'dual_dagger') {
    px(18, 11, 2, 6, '#e0ebff');
    if (st.weapon === 'dual_dagger') px(4, 11, 2, 6, '#e0ebff');
  } else if (st.weapon === 'bag') {
    px(17, 12, 5, 6, '#d9a438');
    px(18, 11, 3, 2, '#ffe875');
  } else if (st.weapon === 'flask') {
    px(17, 11, 4, 5, st.accent);
    px(18, 10, 2, 2, '#ffffff');
  } else if (st.weapon === 'harp') {
    px(17, 9, 4, 7, '#ffe066');
    px(18, 10, 2, 5, '#ffffff');
  } else if (st.weapon === 'whip') {
    px(18, 13, 3, 2, '#6b3e22');
    px(20, 10, 2, 5, '#8c5432');
  }

  ctx.restore();
}

// 繪製大型固定人類 Boss（118×118 霸氣壓迫感，二階段覺醒時周身爆發光環！）
export function drawBossSprite(ctx, bossId, cx, cy, size = 122, t = 0, options = {}) {
  const { hitFlash = false, shakeX = 0, phase2 = false, charging = false } = options;
  ctx.save();
  const rx = Math.round(cx - size / 2 + shakeX);
  const ry = Math.round(cy - size / 2 + Math.sin(t * 2.6) * 2.5);

  const img = getAsset(`boss:${bossId}`);
  if (img) {
    const st = BOSS_STYLES[bossId] || BOSS_STYLES.boss_stage_1;
    // Boss 二階段覺醒／蓄力光環保留於真實立繪背後，提升壓迫感
    if (phase2 || charging) {
      const pulse = 0.25 + 0.2 * Math.sin(t * (charging ? 14 : 6));
      ctx.fillStyle = charging ? 'rgba(255, 240, 120, 0.5)' : st.aura;
      ctx.globalAlpha = charging ? 0.52 : pulse;
      ctx.beginPath();
      ctx.arc(cx + shakeX, cy, size * (phase2 ? 0.48 : 0.44), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // 腳下霸氣接觸陰影
    ctx.fillStyle = 'rgba(5, 4, 12, 0.56)';
    ctx.beginPath();
    ctx.ellipse(cx + shakeX, ry + size - 7, size * 0.34, size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (hitFlash) {
      ctx.filter = 'brightness(2.8) contrast(1.2)';
    }
    drawContainImage(ctx, img, rx, ry, size, size);
    ctx.restore();
    ctx.restore();
    return;
  }

  const st = BOSS_STYLES[bossId] || BOSS_STYLES.boss_stage_1;

  // Boss 霸氣神光／二階段覺醒氣場
  if (phase2 || charging || bossId === 'boss_legendary_hero' || bossId === 'boss_first_hero') {
    const pulse = 0.28 + 0.22 * Math.sin(t * (charging ? 14 : 6));
    ctx.fillStyle = charging ? `rgba(255, 240, 120, ${(pulse + 0.2).toFixed(2)})` : st.aura;
    ctx.globalAlpha = charging ? 0.55 : pulse;
    ctx.beginPath();
    ctx.arc(cx + shakeX, cy, size * (phase2 ? 0.54 : 0.46), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 腳下霸氣暗影
  ctx.fillStyle = 'rgba(5, 4, 12, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx + shakeX, ry + size - 6, size * 0.42, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  const u = size / 32; // 32×32 大型 Boss SFC 點陣網格
  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = hitFlash ? '#ffffff' : color;
    ctx.fillRect(Math.round(rx + gx * u), Math.round(ry + gy * u), Math.max(1, Math.round(gw * u)), Math.max(1, Math.round(gh * u)));
  };

  // 飛揚王者披風（帶微幅飄動）
  const wave = Math.round(Math.sin(t * 4) * 1);
  px(4 + wave, 11, 24, 17, '#090912');
  px(5 + wave, 12, 22, 15, st.cape);
  px(6 + wave, 25, 20, 2, st.trim);

  // 雙翼（龍騎將軍／初代勇者／二階段覺醒）
  if (bossId === 'boss_stage_5' || bossId === 'boss_first_hero' || phase2) {
    px(1, 6, 7, 13, st.aura);
    px(24, 6, 7, 13, st.aura);
    px(2, 8, 5, 9, '#ffffff');
    px(25, 8, 5, 9, '#ffffff');
  }

  // 重裝腿部與戰靴
  px(10, 22, 5, 8, '#0b0c16');
  px(17, 22, 5, 8, '#0b0c16');
  px(11, 23, 3, 6, st.secondary);
  px(18, 23, 3, 6, st.secondary);
  px(10, 28, 5, 2, st.trim);
  px(17, 28, 5, 2, st.trim);

  // 宏偉鎧甲胸甲與巨型肩甲
  px(8, 11, 16, 12, '#0b0c16');
  px(9, 12, 14, 10, st.primary);
  px(13, 12, 6, 10, st.secondary);
  px(15, 13, 2, 8, st.trim);
  // 巨型尖刺肩甲
  px(5, 10, 5, 6, st.primary);
  px(22, 10, 5, 6, st.primary);
  px(5, 10, 5, 2, st.trim);
  px(22, 10, 5, 2, st.trim);

  // 頭部與威嚴面容
  px(11, 4, 10, 8, '#0b0c16');
  px(12, 5, 8, 6, '#f5d2b2');
  px(13, 7, 2, 2, phase2 ? '#ff3b5c' : '#182240');
  px(17, 7, 2, 2, phase2 ? '#ff3b5c' : '#182240');

  // 頭冠／角盔
  px(10, 2, 12, 3, st.trim);
  px(11, 1, 2, 3, '#ffffff');
  px(15, 0, 2, 4, '#ffffff');
  px(19, 1, 2, 3, '#ffffff');

  // 大型標誌武器
  if (st.weapon === 'holy_sword' || st.weapon === 'twin_blade' || st.weapon === 'sword_shield' || st.weapon === 'rapier') {
    // 巨型聖劍
    px(26, 2, 3, 18, '#ffffff');
    px(27, 2, 2, 18, st.aura);
    px(24, 19, 7, 2, st.trim);
    px(26, 21, 3, 4, '#59361e');
    if (st.weapon === 'sword_shield') {
      px(3, 13, 6, 10, st.secondary);
      px(4, 14, 4, 8, st.trim);
      px(5, 16, 2, 4, st.primary);
    } else if (st.weapon === 'twin_blade') {
      px(3, 2, 3, 18, '#ff5299');
      px(4, 2, 1, 18, '#ffffff');
      px(1, 19, 7, 2, st.trim);
    }
  } else if (st.weapon === 'lance') {
    px(26, 0, 3, 28, '#9ec4ff');
    px(25, 0, 5, 6, '#ffffff');
  } else if (st.weapon === 'staff') {
    px(26, 3, 2, 24, '#8c5a2b');
    px(24, 1, 6, 6, st.aura);
    px(26, 3, 2, 2, '#ffffff');
  } else if (st.weapon === 'bow') {
    px(25, 5, 3, 19, '#6e4520');
    px(27, 7, 2, 15, st.trim);
    px(23, 14, 6, 1, '#ffffff');
  }

  ctx.restore();
}

// 繪製 6 間致敬 FC/SFC 經典之專屬固定 Boss 房場景（完整覆蓋戰鬥舞台）
export function drawBossRoomBackdrop(ctx, rect, stage, t) {
  const { x, y, w, h } = rect;
  const img = getAsset(`boss_room:${stage.id}`);
  if (img) {
    drawCoverImage(ctx, img, x, y, w, h, 0.5);
    return;
  }

  const pal = stage.palette;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // 天空／牆壁背景漸層
  const midY = y + Math.round(h * 0.62);
  const bg = ctx.createLinearGradient(x, y, x, midY);
  bg.addColorStop(0, pal.skyTop);
  bg.addColorStop(1, pal.wallDark);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, midY - y);

  // 地板大透視舞台
  const flr = ctx.createLinearGradient(x, midY, x, y + h);
  flr.addColorStop(0, pal.floorDark);
  flr.addColorStop(1, pal.floorLight);
  ctx.fillStyle = flr;
  ctx.fillRect(x, midY, w, y + h - midY);

  // 依六大關繪製專屬固定地標裝潢
  if (stage.id === 1) {
    // 堡壘地下大廳：巨型鐵門、雙側火盆與王國掛毯
    ctx.fillStyle = '#252938';
    ctx.fillRect(x + w * 0.3, y + 18, w * 0.4, midY - y - 18);
    ctx.fillStyle = '#4c546e';
    for (let bx = 0; bx < 7; bx++) {
      ctx.fillRect(x + w * 0.32 + bx * (w * 0.056), y + 22, 4, midY - y - 22);
    }
    // 雙側火焰盆
    for (const fx of [x + 48, x + w - 48]) {
      ctx.fillStyle = '#3a3d4d';
      ctx.fillRect(fx - 14, midY - 14, 28, 16);
      const flk = Math.sin(t * 12 + fx) * 3;
      ctx.fillStyle = '#ff6b2b';
      ctx.fillRect(fx - 10, midY - 30 + flk, 20, 18);
      ctx.fillStyle = '#ffe875';
      ctx.fillRect(fx - 5, midY - 24 + flk, 10, 10);
    }
  } else if (stage.id === 2) {
    // 皇家白色噴泉庭園與玫瑰拱門
    ctx.fillStyle = '#245e31';
    ctx.fillRect(x, midY - 58, w, 58);
    ctx.fillStyle = '#e8e4d8';
    ctx.fillRect(x + w * 0.22, y + 26, 16, midY - y - 26);
    ctx.fillRect(x + w * 0.78 - 16, y + 26, 16, midY - y - 26);
    ctx.fillRect(x + w * 0.22, y + 22, w * 0.56, 14);
    // 噴泉水花
    ctx.fillStyle = '#75d4ff';
    const splash = Math.round(Math.sin(t * 8) * 3);
    ctx.fillRect(x + w * 0.5 - 3, y + 48 + splash, 6, 48);
    ctx.fillStyle = '#ff6b9a';
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(x + 20 + i * 32, midY - 40 + (i % 2) * 14, 7, 7);
    }
  } else if (stage.id === 3) {
    // 古森聖樹祭壇與陽光光柱
    ctx.fillStyle = '#472f1c';
    ctx.fillRect(x + w * 0.34, y, w * 0.32, midY - y);
    ctx.fillStyle = 'rgba(204, 255, 130, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y);
    ctx.lineTo(x + w * 0.45, y);
    ctx.lineTo(x + w * 0.72, y + h);
    ctx.lineTo(x + w * 0.15, y + h);
    ctx.closePath();
    ctx.fill();
  } else if (stage.id === 4) {
    // 沙漠神殿遺跡與古代太陽浮雕
    ctx.fillStyle = '#c48f45';
    for (const px of [x + 28, x + 78, x + w - 98, x + w - 48]) {
      ctx.fillRect(px, y + 14, 20, midY - y - 14);
    }
    ctx.fillStyle = '#fff08a';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 54, 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage.id === 5) {
    // 絕壁雪峰要塞平台與飛雪
    ctx.fillStyle = '#d4e6f7';
    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.lineTo(x + 70, y + 42);
    ctx.lineTo(x + 150, midY);
    ctx.lineTo(x + 250, y + 32);
    ctx.lineTo(x + w, midY);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const sx = x + ((i * 29 + t * 24) % w);
      const sy = y + ((i * 19 + t * 40) % h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else {
    // 第 6 關 王都大聖殿玉座：彩繪玻璃＋金色聖光柱＋皇家紅毯
    for (const wx of [x + 36, x + w / 2 - 22, x + w - 80]) {
      ctx.fillStyle = '#2d4685';
      ctx.fillRect(wx, y + 14, 44, 88);
      ctx.fillStyle = '#75b8ff';
      ctx.fillRect(wx + 6, y + 20, 32, 76);
      ctx.fillStyle = '#ffe878';
      ctx.fillRect(wx + 20, y + 20, 4, 76);
      ctx.fillRect(wx + 6, y + 52, 32, 4);
    }
    ctx.fillStyle = 'rgba(255, 240, 150, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.36, y);
    ctx.lineTo(x + w * 0.64, y);
    ctx.lineTo(x + w * 0.85, y + h);
    ctx.lineTo(x + w * 0.15, y + h);
    ctx.closePath();
    ctx.fill();

    // 皇家紅毯
    ctx.fillStyle = '#9e1c30';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.32, midY);
    ctx.lineTo(x + w * 0.68, midY);
    ctx.lineTo(x + w * 0.82, y + h);
    ctx.lineTo(x + w * 0.18, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffe169';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

// 繪製 SFC 飛出技能／道具特效動畫（0..1 進度）
export function drawBattleVfx(ctx, vfx) {
  if (!vfx) return;
  const p = Math.max(0, Math.min(1, vfx.progress));
  const { sx, sy, tx, ty, kind } = vfx;
  const cx = sx + (tx - sx) * Math.min(1, p * 1.45);
  const cy = sy + (ty - sy) * Math.min(1, p * 1.45);

  ctx.save();
  if (kind === 'fire') {
    if (p < 0.65) {
      ctx.fillStyle = '#ff522b';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff078';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bp = (p - 0.65) / 0.35;
      ctx.strokeStyle = '#ff6b2b';
      ctx.lineWidth = 6 * (1 - bp) + 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 12 + bp * 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 224, 92, ${(1 - bp).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 24 * (1 - bp * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'ice') {
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 + p * 2.5;
      const dist = p < 0.6 ? 0 : (p - 0.6) * 75;
      const px = (p < 0.6 ? cx : tx) + Math.cos(ang) * dist;
      const py = (p < 0.6 ? cy : ty) + Math.sin(ang) * dist;
      ctx.fillStyle = i % 2 === 0 ? '#7ef2ff' : '#ffffff';
      ctx.fillRect(px - 4, py - 4, 8, 8);
    }
  } else if (kind === 'thunder') {
    // 落雷鋸齒柱
    ctx.strokeStyle = '#fff599';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx - 6, 40);
    ctx.lineTo(tx + 12, (ty + 40) * 0.4);
    ctx.lineTo(tx - 10, (ty + 40) * 0.7);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 242, 130, ${(1 - p).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(tx, ty, 16 + p * 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'dark') {
    ctx.fillStyle = `rgba(128, 40, 224, ${(1 - p * 0.5).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p < 0.6 ? cx : tx, p < 0.6 ? cy : ty, 14 + p * 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#180529';
    ctx.beginPath();
    ctx.arc(p < 0.6 ? cx : tx, p < 0.6 ? cy : ty, 8 + p * 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'light') {
    ctx.fillStyle = `rgba(255, 248, 175, ${(0.85 * (1 - p * 0.4)).toFixed(2)})`;
    const bw = 36 * Math.sin(p * Math.PI);
    ctx.fillRect(tx - bw / 2, 42, bw, ty - 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx - bw * 0.25, 42, bw * 0.5, ty - 22);
  } else if (kind === 'heal' || kind === 'buff') {
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + p * 3;
      const rad = 18 + Math.sin(p * Math.PI) * 20;
      ctx.fillStyle = kind === 'heal' ? '#63ff9c' : '#ffe675';
      ctx.fillRect(tx + Math.cos(ang) * rad - 3, ty + Math.sin(ang) * rad - 3, 6, 6);
    }
  } else {
    // 物理斬擊斜光
    const len = 46;
    const sp = Math.min(1, p * 1.6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tx - len * 0.5, ty - len * 0.5);
    ctx.lineTo(tx - len * 0.5 + len * sp, ty - len * 0.5 + len * sp);
    ctx.stroke();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx + len * 0.4, ty - len * 0.4);
    ctx.lineTo(tx + len * 0.4 - len * 0.8 * sp, ty - len * 0.4 + len * 0.8 * sp);
    ctx.stroke();
  }
  ctx.restore();
}
