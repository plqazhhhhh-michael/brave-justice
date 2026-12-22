// 3.2 SFC 16-bit 第一人稱迷宮視窗與六大主題精細像素紋理渲染器（100% 傳統勇者世界風格：地牢／花園／森林／沙漠／高山／王都）

import { DIRS } from './dungeonGen.js';

const TEXTURE_CACHE = new Map();

function hash2d(x, y, seed = 1) {
  let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
  n = (n ^ (n >>> 16)) >>> 0;
  return (n & 0xffff) / 0xffff;
}

// 離屏精細繪製 64×64 SFC 16-bit 牆面像素材質貼圖（每個大關皆有獨特紋理、光影與環境元素）
function getStageWallTexture(stageId, pal) {
  const key = `wall_${stageId}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  if (stageId === 1) {
    // 第 1 關 城堡地下迷宮：交錯冷灰石磚、深縫陰影、青苔與暖橘壁掛火把
    g.fillStyle = pal.wallDark;
    g.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      const offset = row % 2 === 0 ? 0 : 16;
      for (let col = -1; col < 3; col++) {
        const x = col * 32 + offset;
        const v = hash2d(col + 3, row, 11);
        g.fillStyle = v > 0.65 ? pal.wallLight : pal.wallMid;
        g.fillRect(x + 1, y + 1, 30, 14);
        // 磚塊頂部亮邊與底陰影
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.fillRect(x + 1, y + 1, 30, 2);
        g.fillRect(x + 1, y + 1, 2, 14);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(x + 1, y + 13, 30, 2);
        // 磚面微裂紋與點陣顆粒
        for (let k = 0; k < 5; k++) {
          const px = x + 3 + Math.floor(hash2d(col * 7 + k, row * 5, 19) * 24);
          const py = y + 3 + Math.floor(hash2d(col * 3 + k, row * 11, 23) * 8);
          g.fillStyle = k % 2 === 0 ? pal.wallDark : pal.wallLight;
          g.fillRect(px, py, 2, 2);
        }
      }
    }
    // 底部微潮青苔
    g.fillStyle = '#2d4a3a';
    for (let x = 0; x < 64; x += 4) {
      if (hash2d(x, 60, 7) > 0.45) g.fillRect(x, 58, 3, 6);
    }
    // 精緻鐵架與火把底座（火焰動態另繪）
    g.fillStyle = '#1b1d28';
    g.fillRect(29, 26, 6, 16);
    g.fillStyle = '#6b472a';
    g.fillRect(30, 24, 4, 14);
    g.fillStyle = '#8e96b0';
    g.fillRect(27, 24, 10, 3);
  } else if (stageId === 2) {
    // 第 2 關 花園迷宮：多層次修剪翠綠樹籬＋粉紅玫瑰花叢＋底部白石花壇座
    g.fillStyle = pal.wallDark;
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 54; y += 4) {
      for (let x = 0; x < 64; x += 4) {
        const r = hash2d(x, y, 21);
        g.fillStyle = r > 0.62 ? pal.wallLight : r > 0.25 ? pal.wallMid : pal.wallDark;
        g.fillRect(x, y, 4, 4);
        if (r > 0.78) {
          g.fillStyle = '#73cc6e';
          g.fillRect(x, y, 2, 2);
        }
      }
    }
    // 皇家玫瑰花苞點綴
    const roses = [
      [12, 14], [48, 12], [28, 26], [52, 34], [14, 40], [36, 42],
    ];
    for (const [rx, ry] of roses) {
      g.fillStyle = '#a8224e';
      g.fillRect(rx, ry, 5, 5);
      g.fillStyle = pal.accent;
      g.fillRect(rx + 1, ry + 1, 3, 3);
      g.fillStyle = '#ffd1e3';
      g.fillRect(rx + 1, ry + 1, 1, 1);
    }
    // 底部修整白石花壇圍邊
    g.fillStyle = '#d9d2be';
    g.fillRect(0, 54, 64, 10);
    g.fillStyle = '#9e9680';
    g.fillRect(0, 54, 64, 2);
    g.fillRect(0, 62, 64, 2);
    g.fillRect(21, 54, 2, 10);
    g.fillRect(43, 54, 2, 10);
  } else if (stageId === 3) {
    // 第 3 關 森林：粗壯古樹幹直紋樹皮、樹洞陰影、藤蔓與苔蘚
    g.fillStyle = pal.wallDark;
    g.fillRect(0, 0, 64, 64);
    // 3 根併列巨木樹幹輪廓
    const trunks = [
      [0, 22], [22, 20], [42, 22],
    ];
    for (const [tx, tw] of trunks) {
      g.fillStyle = pal.wallMid;
      g.fillRect(tx + 1, 0, tw - 2, 64);
      g.fillStyle = pal.wallLight;
      g.fillRect(tx + 3, 0, Math.floor(tw * 0.4), 64);
      g.fillStyle = pal.wallDark;
      g.fillRect(tx + tw - 4, 0, 3, 64);
      // 垂直樹皮裂紋
      for (let y = 0; y < 64; y += 6) {
        const rx = tx + 2 + Math.floor(hash2d(tx, y, 31) * (tw - 6));
        g.fillStyle = y % 12 === 0 ? pal.wallDark : pal.wallLight;
        g.fillRect(rx, y, 2, 5);
      }
    }
    // 翠綠垂吊藤蔓與上緣樹冠葉簇
    g.fillStyle = '#245229';
    g.fillRect(0, 0, 64, 10);
    g.fillStyle = '#488c42';
    for (let x = 0; x < 64; x += 6) {
      g.fillRect(x, 0, 5, 6 + Math.floor(hash2d(x, 3, 37) * 8));
    }
    g.fillStyle = '#5da649';
    g.fillRect(18, 8, 3, 34);
    g.fillRect(20, 18, 3, 18);
    g.fillRect(46, 6, 3, 28);
    // 根部苔蘚
    g.fillStyle = '#3b6b33';
    g.fillRect(0, 56, 64, 8);
    g.fillStyle = pal.accent;
    g.fillRect(8, 58, 3, 2);
    g.fillRect(36, 59, 4, 2);
  } else if (stageId === 4) {
    // 第 4 關 沙漠：金黃風蝕層紋砂岩壁＋古代太陽神殿幾何浮雕
    g.fillStyle = pal.wallMid;
    g.fillRect(0, 0, 64, 64);
    // 水平風蝕砂岩紋理
    for (let y = 0; y < 64; y += 4) {
      const r = hash2d(1, y, 41);
      g.fillStyle = r > 0.6 ? pal.wallLight : r < 0.3 ? pal.wallDark : pal.wallMid;
      g.fillRect(0, y, 64, 4);
    }
    // 巨型砂岩石磚接縫
    g.fillStyle = pal.wallDark;
    g.fillRect(0, 15, 64, 2);
    g.fillRect(0, 47, 64, 2);
    g.fillRect(31, 0, 2, 16);
    g.fillRect(15, 48, 2, 16);
    g.fillRect(47, 48, 2, 16);
    // 中段古代神殿幾何飾帶與太陽圖騰
    g.fillStyle = '#8c5a22';
    g.fillRect(0, 18, 64, 28);
    g.fillStyle = pal.wallLight;
    g.fillRect(0, 20, 64, 2);
    g.fillRect(0, 42, 64, 2);
    g.fillStyle = pal.accent;
    for (let x = 4; x < 64; x += 16) {
      g.fillRect(x, 26, 8, 2);
      g.fillRect(x + 2, 28, 4, 8);
      g.fillRect(x, 36, 8, 2);
    }
  } else if (stageId === 5) {
    // 第 5 關 高山：冷冽青灰峭壁岩壁、稜角裂縫與積雪覆頂
    g.fillStyle = pal.wallDark;
    g.fillRect(0, 0, 64, 64);
    // 不規則峭壁大岩塊
    const rocks = [
      [0, 6, 30, 24], [30, 8, 34, 22], [0, 30, 22, 34], [22, 30, 24, 34], [46, 30, 18, 34],
    ];
    for (const [rx, ry, rw, rh] of rocks) {
      g.fillStyle = pal.wallMid;
      g.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
      g.fillStyle = pal.wallLight;
      g.fillRect(rx + 2, ry + 2, rw - 5, 4);
      g.fillRect(rx + 2, ry + 2, 3, rh - 6);
      g.fillStyle = pal.wallDark;
      g.fillRect(rx + 1, ry + rh - 3, rw - 2, 2);
    }
    // 頂部厚實白雪積覆與冰柱
    g.fillStyle = '#e8f4ff';
    g.fillRect(0, 0, 64, 8);
    g.fillStyle = '#b9d4ee';
    for (let x = 0; x < 64; x += 8) {
      const h = 3 + Math.floor(hash2d(x, 5, 53) * 7);
      g.fillRect(x, 8, 6, h);
    }
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 64, 4);
  } else {
    // 第 6 關 王都：白金大理石雕柱牆、金線拱飾與彩繪聖殿紋
    g.fillStyle = pal.wallMid;
    g.fillRect(0, 0, 64, 64);
    // 白金大理石基底與淡金石紋
    g.fillStyle = pal.wallLight;
    g.fillRect(4, 4, 56, 56);
    // 左右古典雕柱
    for (const cx of [0, 54]) {
      g.fillStyle = '#d4cebf';
      g.fillRect(cx, 0, 10, 64);
      g.fillStyle = '#ffffff';
      g.fillRect(cx + 2, 0, 3, 64);
      g.fillStyle = pal.wallDark;
      g.fillRect(cx + 8, 0, 2, 64);
    }
    // 頂部與底部金邊線腳
    g.fillStyle = pal.accent;
    g.fillRect(0, 4, 64, 3);
    g.fillRect(0, 57, 64, 3);
    // 中央皇家聖殿彩繪拱窗浮雕
    g.fillStyle = '#2d4685';
    g.fillRect(20, 14, 24, 34);
    g.fillStyle = '#5e88e6';
    g.fillRect(23, 17, 18, 28);
    g.fillStyle = '#ffe578';
    g.fillRect(31, 17, 2, 28);
    g.fillRect(23, 28, 18, 2);
    g.fillStyle = pal.accent;
    g.strokeStyle = pal.accent;
    g.lineWidth = 2;
    g.strokeRect(20, 14, 24, 34);
  }

  TEXTURE_CACHE.set(key, c);
  return c;
}

// 繪製透視梯形斜牆（以 16-bit 垂直切片取樣貼圖，實現真正 SFC 紋理透視＋距離明暗！）
function drawTexturedTrapezoid(ctx, tex, x0, y0Top, y0Bot, x1, y1Top, y1Bot, shadeNear, shadeFar) {
  const dx = x1 - x0;
  const steps = Math.max(2, Math.min(48, Math.ceil(Math.abs(dx) / 2)));
  const dir = dx >= 0 ? 1 : -1;
  const sliceW = Math.abs(dx) / steps;

  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const tm = (t0 + t1) * 0.5;
    const sx = Math.floor(tm * 63);
    const px = dir > 0 ? x0 + i * sliceW : x0 - (i + 1) * sliceW;
    const top = y0Top + (y1Top - y0Top) * tm;
    const bot = y0Bot + (y1Bot - y0Bot) * tm;
    const h = Math.max(1, bot - top);

    ctx.drawImage(tex, sx, 0, 1, 64, Math.floor(px), Math.floor(top), Math.ceil(sliceW) + 1, Math.ceil(h) + 1);

    const shade = shadeNear + (shadeFar - shadeNear) * tm;
    if (shade > 0.02) {
      ctx.fillStyle = `rgba(6, 7, 16, ${shade.toFixed(2)})`;
      ctx.fillRect(Math.floor(px), Math.floor(top), Math.ceil(sliceW) + 1, Math.ceil(h) + 1);
    }
  }
}

// 繪製正面透視牆面
function drawTexturedFrontWall(ctx, tex, x, y, w, h, shade, stageId, t) {
  ctx.drawImage(tex, 0, 0, 64, 64, Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  // 第 1 關壁掛火把動態火焰
  if (stageId === 1 && w >= 42) {
    const fx = x + w * 0.5;
    const fy = y + h * 0.36;
    const flick = Math.sin(t * 14 + x * 0.1) * 2;
    const rad = Math.max(3, w * 0.055);
    ctx.fillStyle = 'rgba(255, 160, 48, 0.25)';
    ctx.beginPath();
    ctx.arc(fx, fy, rad * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6b2b';
    ctx.fillRect(fx - rad, fy - rad * 1.4 + flick * 0.4, rad * 2, rad * 2);
    ctx.fillStyle = '#ffe878';
    ctx.fillRect(fx - rad * 0.5, fy - rad * 0.9 + flick * 0.3, rad, rad * 1.1);
  }
  if (shade > 0.02) {
    ctx.fillStyle = `rgba(6, 7, 16, ${shade.toFixed(2)})`;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  // 復古 SFC 結構邊線讓牆角清晰好辨識
  ctx.strokeStyle = 'rgba(8, 10, 20, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.floor(x) + 0.5, Math.floor(y) + 0.5, Math.ceil(w) - 1, Math.ceil(h) - 1);
}

// 繪製前方走廊中的「下樓樓梯」或「底層 Boss 聖殿傳送門」
function drawStairsVisual(ctx, rect, isBottomFloor, t) {
  const { x, y, w, h } = rect;
  const sw = w * 0.52;
  const sh = h * 0.42;
  const sx = x + (w - sw) / 2;
  const sy = y + h - sh - h * 0.06;

  ctx.save();
  if (isBottomFloor) {
    // 各關最底層：散發金紫神光的「決戰 Boss 大門」
    const gateW = w * 0.58;
    const gateH = h * 0.68;
    const gx = x + (w - gateW) / 2;
    const gy = y + h - gateH - h * 0.04;
    const pulse = 0.72 + 0.28 * Math.sin(t * 4.5);

    ctx.fillStyle = '#140c24';
    ctx.fillRect(gx - 4, gy - 4, gateW + 8, gateH + 6);
    ctx.fillStyle = '#ffd659';
    ctx.fillRect(gx - 2, gy - 2, gateW + 4, gateH + 2);
    const grad = ctx.createLinearGradient(gx, gy, gx, gy + gateH);
    grad.addColorStop(0, `rgba(255, 232, 110, ${pulse.toFixed(2)})`);
    grad.addColorStop(0.5, `rgba(224, 72, 132, ${pulse.toFixed(2)})`);
    grad.addColorStop(1, '#240b38');
    ctx.fillStyle = grad;
    ctx.fillRect(gx + 2, gy + 2, gateW - 4, gateH - 2);
  } else {
    // 一般樓層：經典 SFC 向下石階（附金框高光提示）
    ctx.fillStyle = '#090b16';
    ctx.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - 1, sy - 1, sw + 2, sh + 2);

    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const r = i / steps;
      const stepY = sy + r * sh;
      const stepH = sh / steps;
      const shade = 200 - i * 34;
      ctx.fillStyle = `rgb(${shade}, ${shade - 10}, ${shade + 12})`;
      ctx.fillRect(sx + i * 2, stepY, sw - i * 4, Math.max(2, stepH - 1));
    }
  }
  ctx.restore();
}

/**
 * 繪製完整第一人稱 SFC 16-bit 迷宮視窗
 */
export function renderFirstPersonDungeon(ctx, viewRect, stage, floor, player, anim, t) {
  const { x: vx, y: vy, w: vw, h: vh } = viewRect;
  const pal = stage.palette;
  const tex = getStageWallTexture(stage.id, pal);

  ctx.save();
  ctx.beginPath();
  ctx.rect(vx, vy, vw, vh);
  ctx.clip();

  // 行走微彈跳與撞牆輕震偏移
  const bobY = anim.stepTimer > 0 ? Math.sin((anim.stepTimer / 0.14) * Math.PI) * 5 : 0;
  const bumpX = anim.bumpTimer > 0 ? Math.sin((anim.bumpTimer / 0.18) * Math.PI * 4) * 4 : 0;
  ctx.translate(Math.round(bumpX), Math.round(bobY));

  const horizonY = vy + Math.round(vh * 0.48);

  // 1. 天空／天頂背景（區分室外晴空 vs. 室內拱頂）
  const skyGrad = ctx.createLinearGradient(vx, vy, vx, horizonY);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(vx - 8, vy - 8, vw + 16, horizonY - vy + 12);

  // 室外關卡（花園／沙漠／高山）加入 SFC 像素雲或太陽
  if (stage.id === 2 || stage.id === 4 || stage.id === 5) {
    ctx.fillStyle = stage.id === 4 ? '#fff3a1' : 'rgba(255,255,255,0.75)';
    if (stage.id === 4) {
      ctx.fillRect(vx + vw * 0.72, vy + 18, 22, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx + vw * 0.72 + 4, vy + 22, 14, 14);
    } else {
      const drift = (t * 8) % (vw + 60);
      const cx = vx + ((drift + 40) % (vw + 60)) - 30;
      ctx.fillRect(cx, vy + 18, 44, 10);
      ctx.fillRect(cx + 8, vy + 12, 26, 8);
    }
  } else {
    // 室內／密林天頂透視橫樑紋理
    for (let i = 0; i < 5; i++) {
      const r = i / 5;
      const ly = vy + Math.round((horizonY - vy) * r);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(vx, ly, vw, 2);
    }
  }

  // 2. 透視地板（16-bit 漸層＋橫向深度磚紋＋第 6 關皇家紅毯！）
  const flrGrad = ctx.createLinearGradient(vx, horizonY, vx, vy + vh);
  flrGrad.addColorStop(0, pal.floorDark);
  flrGrad.addColorStop(1, pal.floorLight);
  ctx.fillStyle = flrGrad;
  ctx.fillRect(vx - 8, horizonY, vw + 16, vy + vh - horizonY + 12);

  // 地板透視磚格線
  const floorRows = [0.06, 0.14, 0.26, 0.44, 0.68, 0.96];
  const stepPhase = (player.x + player.y) % 2;
  for (let i = 0; i < floorRows.length - 1; i++) {
    const yA = horizonY + (vy + vh - horizonY) * floorRows[i];
    const yB = horizonY + (vy + vh - horizonY) * floorRows[i + 1];
    if ((i + stepPhase) % 2 === 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.fillRect(vx, yA, vw, yB - yA);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(vx, Math.floor(yA), vw, 1);
  }
  // 第 6 關王都：中央金邊深紅皇家地毯透視梯形
  if (stage.id === 6) {
    ctx.fillStyle = '#9e1c30';
    ctx.beginPath();
    ctx.moveTo(vx + vw * 0.44, horizonY);
    ctx.lineTo(vx + vw * 0.56, horizonY);
    ctx.lineTo(vx + vw * 0.72, vy + vh + 8);
    ctx.lineTo(vx + vw * 0.28, vy + vh + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffe169';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 3. 四層景深第一人稱牆體投影（從遠 d=3 畫到近 d=0）
  // 定義每個深度的視窗內縮框架（d=0 為貼近螢幕外框，d=4 為最深消失點）
  const scales = [1.0, 0.66, 0.42, 0.26, 0.15];
  const shades = [0.0, 0.22, 0.42, 0.60, 0.74];
  const frameAt = (d) => {
    const s = scales[d];
    const fw = vw * s;
    const fh = vh * s;
    return {
      x: vx + (vw - fw) / 2,
      y: horizonY - fh * 0.48,
      w: fw,
      h: fh,
    };
  };

  const fwd = DIRS[player.dir];
  const left = DIRS[(player.dir + 3) % 4];
  const right = DIRS[(player.dir + 1) % 4];
  const isWall = (gx, gy) => {
    if (gx < 0 || gy < 0 || gx >= floor.size || gy >= floor.size) return true;
    return floor.grid[gy][gx] !== 0;
  };
  const isBottomFloor = player.floor >= stage.floors;

  // 遠方深處背景（室內為深邃黑暗，室外花園／沙漠／高山則自然融入遠景地平線）
  const far = frameAt(4);
  const isOutdoor = stage.id === 2 || stage.id === 4 || stage.id === 5;
  if (isOutdoor) {
    ctx.fillStyle = pal.skyBot;
    ctx.fillRect(far.x, far.y, far.w, Math.max(1, horizonY - far.y));
    ctx.fillStyle = pal.floorDark;
    ctx.fillRect(far.x, horizonY, far.w, Math.max(1, far.y + far.h - horizonY));
  } else {
    ctx.fillStyle = '#070812';
    ctx.fillRect(far.x, far.y, far.w, far.h);
  }

  for (let d = 3; d >= 0; d--) {
    const cx = player.x + fwd.dx * d;
    const cy = player.y + fwd.dy * d;
    const nearF = frameAt(d);
    const farF = frameAt(d + 1);
    const shNear = shades[d];
    const shFar = shades[d + 1];

    // 先處理該深度左右兩側鄰格（側邊斜牆，或側邊開口看進去的側前牆）
    const lx = cx + left.dx;
    const ly = cy + left.dy;
    const rx = cx + right.dx;
    const ry = cy + right.dy;

    if (isWall(lx, ly)) {
      drawTexturedTrapezoid(
        ctx,
        tex,
        nearF.x,
        nearF.y,
        nearF.y + nearF.h,
        farF.x,
        farF.y,
        farF.y + farF.h,
        shNear + 0.08,
        shFar + 0.08
      );
    } else {
      // 左側是開口通道：若左前格是牆，繪製開口盡頭的正面牆切片
      const lfx = lx + fwd.dx;
      const lfy = ly + fwd.dy;
      if (isWall(lfx, lfy)) {
        drawTexturedFrontWall(ctx, tex, nearF.x, farF.y, farF.x - nearF.x, farF.h, shFar + 0.06, stage.id, t);
      }
    }

    if (isWall(rx, ry)) {
      drawTexturedTrapezoid(
        ctx,
        tex,
        nearF.x + nearF.w,
        nearF.y,
        nearF.y + nearF.h,
        farF.x + farF.w,
        farF.y,
        farF.y + farF.h,
        shNear + 0.14,
        shFar + 0.14
      );
    } else {
      const rfx = rx + fwd.dx;
      const rfy = ry + fwd.dy;
      if (isWall(rfx, rfy)) {
        drawTexturedFrontWall(
          ctx,
          tex,
          farF.x + farF.w,
          farF.y,
          nearF.x + nearF.w - (farF.x + farF.w),
          farF.h,
          shFar + 0.08,
          stage.id,
          t
        );
      }
    }

    // 若該格本身就是下樓樓梯（且不是貼臉 d=0 後方），繪製樓梯／Boss 傳送大門
    if (d > 0 && cx === floor.stairs.x && cy === floor.stairs.y) {
      drawStairsVisual(ctx, farF, isBottomFloor, t);
    }

    // 若正前方一格是實牆，覆蓋整個 farF 成為正面牆！
    const fx = cx + fwd.dx;
    const fy = cy + fwd.dy;
    if (isWall(fx, fy)) {
      drawTexturedFrontWall(ctx, tex, farF.x, farF.y, farF.w, farF.h, shFar, stage.id, t);
    }
  }

  // 4. 環境微粒子（第 3 關森林光斑／第 5 關飛雪／第 6 關聖光塵埃）
  if (stage.id === 3 || stage.id === 5 || stage.id === 6) {
    for (let i = 0; i < 10; i++) {
      const px = vx + ((i * 39 + Math.sin(t * 1.3 + i) * 20 + vw) % vw);
      const py = vy + ((i * 29 + t * (stage.id === 5 ? 36 : 12)) % vh);
      ctx.fillStyle = stage.id === 5 ? '#ffffff' : pal.accent;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(Math.round(px), Math.round(py), stage.id === 5 ? 2 : 3, stage.id === 5 ? 2 : 3);
    }
    ctx.globalAlpha = 1;
  }

  // 5. 遇敵旋轉切場（經典 DQ/FF 漩渦黑幕轉場，約 0.55 秒）
  if (anim.swirlProgress > 0) {
    const p = Math.min(1, anim.swirlProgress);
    const cx = vx + vw / 2;
    const cy = vy + vh / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(p * Math.PI * 2.4);
    ctx.fillStyle = `rgba(6, 5, 16, ${(p * 0.85).toFixed(2)})`;
    const blades = 8;
    for (let b = 0; b < blades; b++) {
      ctx.rotate((Math.PI * 2) / blades);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(vw, -vh * 0.25 * p);
      ctx.lineTo(vw, vh * 0.25 * p);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. 中毒走步紫光閃爍（或踩中陷阱紅閃）
  if (anim.poisonFlash > 0) {
    ctx.fillStyle = `rgba(182, 66, 255, ${(anim.poisonFlash * 0.45).toFixed(2)})`;
    ctx.fillRect(vx, vy, vw, vh);
  }
  if (anim.trapFlash > 0) {
    ctx.fillStyle = `rgba(255, 58, 78, ${(anim.trapFlash * 0.5).toFixed(2)})`;
    ctx.fillRect(vx, vy, vw, vh);
  }

  ctx.restore();
}
