// SFC 16-bit 魔族角色立繪與魔族城鎮四大場景像素繪製器（100% 魔族與怪物美學）

import { SCREEN_W, drawDitherBand } from './sfcDraw.js';

// 為全 27 種我方職業定義專屬 SFC 配色、角飾、武器與光環，確保酒館招募與狀態頁每隻魔族立繪辨識度十足
const PORTRAIT_THEMES = {
  // 主角 6 職
  demon_heir: { bg: '#211038', skin: '#d8c4f0', armor: '#6e1d3c', trim: '#ffd65c', horn: '#ffe082', style: 'crown_horns', eye: '#ff5277' },
  demon_blade: { bg: '#2e0e1d', skin: '#d8c4f0', armor: '#8c1b2f', trim: '#ff9a3c', horn: '#ffd257', style: 'greatsword', eye: '#ff3b5c' },
  abyssal_warlock: { bg: '#130e36', skin: '#cbb8eb', armor: '#38206e', trim: '#9c78ff', horn: '#c7a4ff', style: 'hood_staff', eye: '#7df2ff' },
  destroyer_fiend: { bg: '#380c12', skin: '#e6b8b8', armor: '#5c0e1c', trim: '#ffbe3d', horn: '#ff7043', style: 'demon_wings', eye: '#ffe600' },
  void_archfiend: { bg: '#0c1238', skin: '#c4d4ff', armor: '#20185c', trim: '#6be5ff', horn: '#8ae8ff', style: 'void_halo', eye: '#b28cff' },
  lord_of_demon_realm: { bg: '#2a0c3d', skin: '#efe0ff', armor: '#2b0d42', trim: '#ffe66d', horn: '#fff08a', style: 'overlord', eye: '#ff477e' },

  // 下級同伴 6 職
  skeleton_soldier: { bg: '#1b1d2b', skin: '#e8e4d5', armor: '#3d3f54', trim: '#9da7c9', horn: '#c7c2b0', style: 'skull', eye: '#69ffb4' },
  goblin_rogue: { bg: '#182b18', skin: '#66b856', armor: '#6b4c32', trim: '#c79b5b', horn: '#4d9440', style: 'goblin_ears', eye: '#ffe347' },
  imp: { bg: '#241038', skin: '#9f63d6', armor: '#391b5c', trim: '#ff7eb6', horn: '#e8b5ff', style: 'imp_wings', eye: '#fff066' },
  ghost_mage: { bg: '#122238', skin: '#c4e6ff', armor: '#2f4b78', trim: '#8cf2ff', horn: '#75b8ff', style: 'ghost', eye: '#fff699' },
  heal_slime: { bg: '#0f2836', skin: '#4fd1e8', armor: '#2a85a8', trim: '#c4fbff', horn: '#8af0ff', style: 'slime', eye: '#ffffff' },
  night_bat: { bg: '#241430', skin: '#7d569e', armor: '#4c265e', trim: '#ff96c5', horn: '#b082d9', style: 'bat_ears', eye: '#ff668c' },

  // 中級同伴 6 職
  armored_orc: { bg: '#2b1c12', skin: '#5a8f49', armor: '#5c4033', trim: '#d9b57e', horn: '#f5ebd6', style: 'tusks', eye: '#ff7847' },
  shadow_wolf: { bg: '#151829', skin: '#5b6482', armor: '#272c42', trim: '#78d9ff', horn: '#929ec2', style: 'wolf', eye: '#ff6e42' },
  flame_fiend: { bg: '#36130c', skin: '#c44b2b', armor: '#4a1b12', trim: '#ffc145', horn: '#ffdf85', style: 'bull_horns', eye: '#fff066' },
  necromancer: { bg: '#141126', skin: '#b5bed4', armor: '#292447', trim: '#a67cff', horn: '#d6c4ff', style: 'hood_staff', eye: '#66f0ff' },
  alchemist_slime: { bg: '#0c2b2e', skin: '#4be8b0', armor: '#1f7a68', trim: '#ffe66d', horn: '#a3ffdf', style: 'slime', eye: '#ffffff' },
  succubus: { bg: '#330e2b', skin: '#f0bdd6', armor: '#69184e', trim: '#ff75c3', horn: '#b83b84', style: 'bat_ears', eye: '#ff4291' },

  // 一般上級 6 職
  gargoyle_warlord: { bg: '#212229', skin: '#898e9e', armor: '#4c5163', trim: '#d6a45c', horn: '#b8becf', style: 'demon_wings', eye: '#ffaa33' },
  crimson_reaper: { bg: '#260b16', skin: '#d9c4cc', armor: '#4a1026', trim: '#ff4d6d', horn: '#ffb3c1', style: 'hood_staff', eye: '#ff2e63' },
  archdemon: { bg: '#380c12', skin: '#d64538', armor: '#541219', trim: '#ffca3a', horn: '#ffe58f', style: 'demon_wings', eye: '#fff066' },
  abyssal_lich: { bg: '#150d30', skin: '#d9d4c7', armor: '#3b1663', trim: '#63ffda', horn: '#b0ffea', style: 'skull', eye: '#63ffda' },
  abyssal_priest: { bg: '#300b1b', skin: '#f0d8e0', armor: '#731434', trim: '#ffd166', horn: '#ff8fab', style: 'crown_horns', eye: '#ff3864' },
  nightmare_queen: { bg: '#290f36', skin: '#e8c4f5', armor: '#5e1c7a', trim: '#ffd166', horn: '#ff85d0', style: 'imp_wings', eye: '#70f5ff' },

  // 3 大複合型隱藏上級
  demon_dragon_knight: { bg: '#33120b', skin: '#d96b43', armor: '#6e1919', trim: '#ffe45e', horn: '#ffd447', style: 'overlord', eye: '#66f7ff' },
  netherworld_sage: { bg: '#0c1c36', skin: '#d0e2ff', armor: '#1f366e', trim: '#70ffea', horn: '#a3fff1', style: 'void_halo', eye: '#ffe866' },
  abyssal_paladin: { bg: '#261433', skin: '#d2c2e8', armor: '#48286b', trim: '#ffe26a', horn: '#fff0a6', style: 'crown_horns', eye: '#ff70a6' },
};

// 繪製 32×32（可縮放）SFC 16-bit 魔族角色立繪（供酒館招募、隊伍編成、狀態頁、教會轉職使用）
export function drawDemonPortrait(ctx, jobId, x, y, size = 32) {
  const th = PORTRAIT_THEMES[jobId] || PORTRAIT_THEMES.demon_heir;
  const s = size / 16; // 以 16×16 像素網格精準繪製，縮放完全銳利

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // 立繪底框與背景漸層
  ctx.fillStyle = '#06070f';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = th.bg;
  ctx.fillRect(s, s, size - s * 2, size - s * 2);

  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(gx * s), Math.round(gy * s), Math.max(1, Math.round(gw * s)), Math.max(1, Math.round(gh * s)));
  };

  // 背景光暈／魔紋
  if (th.style === 'overlord' || th.style === 'void_halo') {
    px(3, 2, 10, 1, th.trim);
    px(2, 3, 1, 8, th.trim);
    px(13, 3, 1, 8, th.trim);
  }
  if (th.style === 'demon_wings' || th.style === 'imp_wings' || th.style === 'overlord') {
    px(1, 6, 3, 5, th.armor);
    px(12, 6, 3, 5, th.armor);
    px(1, 5, 2, 2, th.trim);
    px(13, 5, 2, 2, th.trim);
  }

  // 特殊種族輪廓：史萊姆
  if (th.style === 'slime') {
    px(4, 6, 8, 8, th.skin);
    px(3, 8, 10, 6, th.skin);
    px(6, 4, 4, 2, th.skin);
    px(5, 7, 2, 2, '#ffffff');
    px(5, 9, 2, 2, '#102230');
    px(9, 9, 2, 2, '#102230');
    px(6, 12, 4, 1, '#102230');
    px(5, 3, 6, 1, th.trim); // 治療光環
    ctx.restore();
    return;
  }

  // 肩膀與鎧甲／魔袍
  px(3, 11, 10, 4, th.armor);
  px(4, 10, 8, 2, th.armor);
  px(6, 11, 4, 4, th.trim);
  px(3, 11, 2, 1, th.trim);
  px(11, 11, 2, 1, th.trim);

  // 頭部與臉
  px(5, 4, 6, 6, th.skin);
  px(4, 5, 8, 4, th.skin);

  // 種族特徵（角／耳／骷髏／幽靈／兜帽）
  if (th.style === 'crown_horns' || th.style === 'overlord' || th.style === 'greatsword') {
    px(3, 2, 2, 3, th.horn);
    px(11, 2, 2, 3, th.horn);
    px(5, 3, 6, 1, th.trim);
  } else if (th.style === 'bull_horns') {
    px(2, 2, 3, 2, th.horn);
    px(11, 2, 3, 2, th.horn);
    px(2, 4, 2, 2, th.horn);
    px(12, 4, 2, 2, th.horn);
  } else if (th.style === 'goblin_ears' || th.style === 'lizard') {
    px(2, 5, 2, 2, th.skin);
    px(12, 5, 2, 2, th.skin);
    px(5, 3, 6, 1, th.armor);
  } else if (th.style === 'bat_ears' || th.style === 'wolf') {
    px(4, 2, 2, 3, th.horn);
    px(10, 2, 2, 3, th.horn);
  } else if (th.style === 'hood_staff' || th.style === 'ghost') {
    px(4, 3, 8, 2, th.armor);
    px(3, 4, 2, 6, th.armor);
    px(11, 4, 2, 6, th.armor);
    px(6, 3, 4, 1, th.trim);
  } else if (th.style === 'tusks') {
    px(5, 9, 1, 2, th.horn);
    px(10, 9, 1, 2, th.horn);
  } else if (th.style === 'skull') {
    px(6, 9, 4, 2, '#1b1d2b');
    px(7, 9, 1, 2, th.skin);
    px(9, 9, 1, 2, th.skin);
  }

  // 雙眼（SFC 銳利雙點亮眼）
  px(5, 6, 2, 2, '#0c0814');
  px(9, 6, 2, 2, '#0c0814');
  px(6, 6, 1, 1, th.eye);
  px(10, 6, 1, 1, th.eye);

  // 邊框高光
  ctx.strokeStyle = '#9aa8d1';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
  ctx.restore();
}

// ===== 100% 魔族風格城鎮與三大建築室內 SFC 背景 =====

export function drawDemonTownBackdrop(ctx, t) {
  // 魔界暗紫緋紅夜空
  drawDitherBand(ctx, 0, 0, SCREEN_W, 32, '#0d061c', '#1a0c36');
  drawDitherBand(ctx, 0, 32, SCREEN_W, 34, '#241042', '#3d1547');
  drawDitherBand(ctx, 0, 66, SCREEN_W, 24, '#290f2e', '#16091c');
  ctx.fillStyle = '#120a1c';
  ctx.fillRect(0, 90, SCREEN_W, 180);

  // 遠方殘破舊魔王宮尖塔剪影與赤月
  ctx.fillStyle = '#a8324a';
  ctx.fillRect(198, 12, 16, 16);
  ctx.fillStyle = '#d95763';
  ctx.fillRect(200, 14, 10, 10);

  ctx.fillStyle = '#170b26';
  ctx.fillRect(94, 24, 52, 66);
  ctx.fillRect(102, 12, 10, 16);
  ctx.fillRect(128, 16, 10, 14);
  ctx.fillStyle = '#c05cff';
  ctx.fillRect(117, 36, 6, 10);

  // 左：暗影酒場（木桶、羊角看板、橘光窗）
  ctx.fillStyle = '#24132e';
  ctx.fillRect(8, 48, 62, 46);
  ctx.fillStyle = '#3b1e3d';
  ctx.fillRect(4, 42, 70, 8);
  ctx.fillStyle = '#ff9d3b';
  ctx.fillRect(18, 58, 12, 12);
  ctx.fillRect(44, 58, 12, 12);
  ctx.fillStyle = '#140814';
  ctx.fillRect(32, 72, 12, 22);

  // 中：魔鍛黑市（熔爐紅光與煙囪）
  ctx.fillStyle = '#261426';
  ctx.fillRect(86, 52, 68, 42);
  ctx.fillStyle = '#3b1a29';
  ctx.fillRect(92, 38, 12, 16);
  // 煙囪紫紅火星
  const sparkY = 30 - (Math.floor(t * 10) % 10);
  ctx.fillStyle = '#ff6b4a';
  ctx.fillRect(96, sparkY, 3, 3);
  ctx.fillStyle = '#ff5733';
  ctx.fillRect(108, 66, 24, 16);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(114, 72, 12, 8);

  // 右：暗黑聖堂（哥德尖塔與幽藍彩繪窗）
  ctx.fillStyle = '#1b1433';
  ctx.fillRect(170, 38, 62, 56);
  ctx.fillStyle = '#2d2152';
  ctx.beginPath();
  ctx.moveTo(168, 38);
  ctx.lineTo(201, 14);
  ctx.lineTo(234, 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#75b8ff';
  ctx.fillRect(195, 48, 12, 18);
  ctx.fillStyle = '#d48aff';
  ctx.fillRect(198, 52, 6, 10);

  // 鬼火石燈籠與暗紅進軍傳送門光暈
  const glow = Math.sin(t * 4) > 0 ? '#7effd4' : '#4ec4b6';
  ctx.fillStyle = glow;
  ctx.fillRect(76, 78, 4, 5);
  ctx.fillRect(160, 78, 4, 5);

  // 地面石板
  drawDitherBand(ctx, 0, 92, SCREEN_W, 18, '#221730', '#181024');
}

export function drawTavernInterior(ctx, t) {
  // 黑石與深色腐木牆
  drawDitherBand(ctx, 0, 0, SCREEN_W, 74, '#241426', '#180d1c');
  ctx.fillStyle = '#120a14';
  ctx.fillRect(0, 74, SCREEN_W, 196);

  // 牆上破舊魔族戰旗與惡魔羊角吊燈
  ctx.fillStyle = '#6e1930';
  ctx.fillRect(16, 12, 18, 28);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(22, 18, 6, 6);

  // 吊燈搖曳鬼火
  const flame = Math.sin(t * 6) > 0 ? '#ffcf5c' : '#ff8a3d';
  ctx.fillStyle = '#52445c';
  ctx.fillRect(102, 8, 36, 4);
  ctx.fillStyle = flame;
  ctx.fillRect(104, 4, 4, 4);
  ctx.fillRect(118, 4, 4, 4);
  ctx.fillRect(132, 4, 4, 4);

  // 吧檯與老惡魔酒保
  ctx.fillStyle = '#47281e';
  ctx.fillRect(72, 46, 96, 22);
  ctx.fillStyle = '#6e402e';
  ctx.fillRect(72, 46, 96, 4);
  // 老惡魔酒保點陣剪影
  ctx.fillStyle = '#993d54';
  ctx.fillRect(114, 28, 12, 18);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(112, 24, 3, 5);
  ctx.fillRect(125, 24, 3, 5);
  ctx.fillStyle = '#fff066';
  ctx.fillRect(117, 33, 2, 2);
  ctx.fillRect(122, 33, 2, 2);

  // 桌邊 3 位常駐喝酒魔族路人（冒綠煙魔藥杯！）
  const patronColors = ['#d9d4c7', '#7b63a8', '#52d6e8'];
  [26, 186, 212].forEach((px, i) => {
    ctx.fillStyle = patronColors[i];
    ctx.fillRect(px, 44, 12, 16);
    ctx.fillStyle = '#0f0914';
    ctx.fillRect(px + 2, 48, 2, 2);
    ctx.fillRect(px + 7, 48, 2, 2);
    // 冒綠煙酒杯
    ctx.fillStyle = '#63ff9c';
    ctx.fillRect(px + 13, 52, 4, 6);
    if (Math.sin(t * 4 + i) > 0) {
      ctx.fillRect(px + 14, 48, 2, 2);
    }
  });
}

export function drawShopInterior(ctx, t) {
  // 魔鍛黑市：滾燙紫紅魔焰熔爐與鐵砧
  drawDitherBand(ctx, 0, 0, SCREEN_W, 74, '#29101c', '#170812');
  ctx.fillStyle = '#11070d';
  ctx.fillRect(0, 74, SCREEN_W, 196);

  // 熔爐拱門與魔焰
  ctx.fillStyle = '#3d2836';
  ctx.fillRect(88, 14, 64, 54);
  const fireCol = Math.sin(t * 8) > 0 ? '#ff5e3a' : '#d9387a';
  ctx.fillStyle = fireCol;
  ctx.fillRect(100, 28, 40, 36);
  ctx.fillStyle = '#ffe566';
  ctx.fillRect(108, 40, 24, 22);

  // 牆上武器陳列（魔劍與戰斧）
  ctx.fillStyle = '#9aa8c7';
  ctx.fillRect(22, 22, 4, 24);
  ctx.fillRect(18, 38, 12, 3);
  ctx.fillRect(46, 20, 4, 26);
  ctx.fillRect(42, 20, 12, 8);

  // 右側巨型黑鐵砧與魔族鍛造師
  ctx.fillStyle = '#4f5569';
  ctx.fillRect(178, 48, 26, 12);
  ctx.fillStyle = '#703d2c';
  ctx.fillRect(184, 24, 14, 22);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(182, 20, 3, 5);
  ctx.fillRect(197, 20, 3, 5);
}

export function drawChurchInterior(ctx, t) {
  // 暗黑聖堂：哥德黑石尖拱、暗紫彩繪玻璃、魔神石像與漂浮黑燭
  drawDitherBand(ctx, 0, 0, SCREEN_W, 74, '#130c29', '#0b071a');
  ctx.fillStyle = '#090614';
  ctx.fillRect(0, 74, SCREEN_W, 196);

  // 彩繪玻璃窗（左中右三扇）
  [36, 108, 180].forEach((wx, i) => {
    ctx.fillStyle = i === 1 ? '#5e2c91' : '#2a3875';
    ctx.fillRect(wx, 12, 24, 42);
    ctx.fillStyle = i === 1 ? '#b985ff' : '#6ec6ff';
    ctx.fillRect(wx + 6, 18, 12, 28);
    ctx.fillStyle = '#130c29';
    ctx.fillRect(wx + 11, 12, 2, 42);
    ctx.fillRect(wx, 30, 24, 2);
  });

  // 中央魔神祭壇與大祭司
  ctx.fillStyle = '#33294d';
  ctx.fillRect(96, 52, 48, 18);
  ctx.fillStyle = '#9975cc';
  ctx.fillRect(113, 30, 14, 22);
  ctx.fillStyle = '#ffe378';
  ctx.fillRect(116, 26, 8, 4);

  // 漂浮黑燭幽光
  const floatY = Math.round(Math.sin(t * 3.5) * 2);
  [76, 160].forEach((cx) => {
    ctx.fillStyle = '#241b38';
    ctx.fillRect(cx, 38 + floatY, 4, 12);
    ctx.fillStyle = '#8ef5ff';
    ctx.fillRect(cx + 1, 33 + floatY, 2, 5);
  });
}
