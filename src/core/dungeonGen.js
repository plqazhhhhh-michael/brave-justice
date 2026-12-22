// 3.1 純 Roguelike 隨機迷宮生成器：支援 6 大關含外牆偶數尺寸（10×10 ～ 20×20）與 1～6 層遞增、100% 連通性與最深處樓梯定位

export const DIRS = [
  { id: 0, name: '北', short: 'N', dx: 0, dy: -1 },
  { id: 1, name: '東', short: 'E', dx: 1, dy: 0 },
  { id: 2, name: '南', short: 'S', dx: 0, dy: 1 },
  { id: 3, name: '西', short: 'W', dx: -1, dy: 0 },
];

function shuffle(arr, rng = Math.random) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 生成純 Roguelike 偶數邊長（含外圍實牆）隨機迷宮
 * 格值：1 = 實牆, 0 = 通行道路
 * 針對偶數邊長（10,12,14,16,18,20）特別優化：
 * 1. 先在奇數座標 (1,3,...,size-3) 執行遞迴回溯迷宮生成，確保主骨架 100% 連通且充滿岔路。
 * 2. 活化偶數邊界條帶（x = size-2 與 y = size-2），挖出自然延伸的支道與角落密室，徹底消除偶數迷宮常見的雙層死牆浪費。
 * 3. 適度打通約 12% 內牆形成環狀路線，兼顧迷路緊張感與探索節奏。
 * 4. 以 BFS 計算起點到所有通道的最短路徑距離，將下樓樓梯放在最深處。
 */
export function generateRoguelikeFloor(gridSize, rng = Math.random) {
  const size = Math.max(10, gridSize);
  const grid = Array.from({ length: size }, () => Array(size).fill(1));

  // 起點選在奇數格隨機位置（偏向四個內部象限之一）
  const oddMax = size % 2 === 0 ? size - 3 : size - 2;
  const oddCoords = [];
  for (let i = 1; i <= oddMax; i += 2) oddCoords.push(i);

  const startX = oddCoords[Math.floor(rng() * Math.min(2, oddCoords.length))];
  const startY = oddCoords[Math.floor(rng() * Math.min(2, oddCoords.length))];

  // 1. Iterative Recursive Backtracker on odd coordinates
  grid[startY][startX] = 0;
  const stack = [[startX, startY]];
  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const dirs = shuffle(
      [
        [0, -2],
        [2, 0],
        [0, 2],
        [-2, 0],
      ],
      rng
    );
    let carved = false;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 1 && nx <= oddMax && ny >= 1 && ny <= oddMax && grid[ny][nx] === 1) {
        grid[cy + dy / 2][cx + dx / 2] = 0;
        grid[ny][nx] = 0;
        stack.push([nx, ny]);
        carved = true;
        break;
      }
    }
    if (!carved) stack.pop();
  }

  // 2. 偶數尺寸邊界條帶活化（x = size - 2 與 y = size - 2，絕不破開最外牆 x/y = 0 或 size - 1）
  if (size % 2 === 0) {
    const edge = size - 2;
    // 沿右側內緣挖出 2～4 段相連支路
    let run = 0;
    for (let y = 1; y <= edge; y++) {
      const canConnectLeft = grid[y][edge - 1] === 0;
      const prevOpen = y > 1 && grid[y - 1][edge] === 0;
      if (canConnectLeft && (rng() < 0.48 || (prevOpen && run < 3 && rng() < 0.6))) {
        grid[y][edge] = 0;
        run++;
      } else if (prevOpen && run < 2 && rng() < 0.45 && y < edge) {
        grid[y][edge] = 0;
        run++;
      } else {
        run = 0;
      }
    }
    // 沿下側內緣挖出 2～4 段相連支路
    run = 0;
    for (let x = 1; x <= edge; x++) {
      const canConnectUp = grid[edge - 1][x] === 0;
      const prevOpen = x > 1 && grid[edge][x - 1] === 0;
      if (canConnectUp && (rng() < 0.48 || (prevOpen && run < 3 && rng() < 0.6))) {
        grid[edge][x] = 0;
        run++;
      } else if (prevOpen && run < 2 && rng() < 0.45 && x < edge) {
        grid[edge][x] = 0;
        run++;
      } else {
        run = 0;
      }
    }
  }

  // 3. 適度打通部分分隔牆形成經典地牢迴路（避免產生 2×2 空曠大洞以維持地牢走廊壓迫感）
  const createsOpenSquare = (x, y) => {
    const checks = [
      [[0, 0], [1, 0], [0, 1], [1, 1]],
      [[-1, 0], [0, 0], [-1, 1], [0, 1]],
      [[0, -1], [1, -1], [0, 0], [1, 0]],
      [[-1, -1], [0, -1], [-1, 0], [0, 0]],
    ];
    for (const sq of checks) {
      let openCount = 0;
      for (const [ox, oy] of sq) {
        const tx = x + ox;
        const ty = y + oy;
        if (tx === x && ty === y) {
          openCount++;
        } else if (tx >= 0 && tx < size && ty >= 0 && ty < size && grid[ty][tx] === 0) {
          openCount++;
        }
      }
      if (openCount === 4) return true;
    }
    return false;
  };

  for (let y = 2; y < size - 2; y++) {
    for (let x = 2; x < size - 2; x++) {
      if (grid[y][x] !== 1) continue;
      const horizBridge = grid[y][x - 1] === 0 && grid[y][x + 1] === 0 && grid[y - 1][x] === 1 && grid[y + 1][x] === 1;
      const vertBridge = grid[y - 1][x] === 0 && grid[y + 1][x] === 0 && grid[y][x - 1] === 1 && grid[y][x + 1] === 1;
      if ((horizBridge || vertBridge) && rng() < 0.14 && !createsOpenSquare(x, y)) {
        grid[y][x] = 0;
      }
    }
  }

  // 4. BFS 找出距離起點最遠的通道格作為「下樓樓梯」
  const dist = Array.from({ length: size }, () => Array(size).fill(-1));
  const queue = [[startX, startY]];
  dist[startY][startX] = 0;
  let farthest = { x: startX, y: startY, d: 0 };

  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    const cd = dist[cy][cx];
    if (cd > farthest.d) {
      farthest = { x: cx, y: cy, d: cd };
    }
    for (const dir of DIRS) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && grid[ny][nx] === 0 && dist[ny][nx] === -1) {
        dist[ny][nx] = cd + 1;
        queue.push([nx, ny]);
      }
    }
  }

  // 決定起點初始面向：自動面對可通行的走廊，避免開局面壁
  let startDir = 1;
  for (const d of DIRS) {
    if (grid[startY + d.dy]?.[startX + d.dx] === 0) {
      startDir = d.id;
      break;
    }
  }

  const explored = Array.from({ length: size }, () => Array(size).fill(false));

  return {
    size,
    grid,
    explored,
    markers: {}, // key: `${x},${y}` -> 'stairs' | 'chest' | 'trap' | 'merchant'
    start: { x: startX, y: startY, dir: startDir },
    stairs: { x: farthest.x, y: farthest.y },
    shortestPathSteps: farthest.d,
    floorStats: {
      chestsFound: 0,
      merchantsFound: 0,
      stepsOnFloor: 0,
      cooldownEncounter: 2, // 開局前 2 步微保護，體感更舒適
      cooldownChest: 0,
      cooldownTrap: 2,
    },
  };
}

// 揭示玩家所在格與周圍相鄰視線格（供小地圖與全層大地圖自動繪圖）
export function revealAround(floor, px, py, dirId) {
  const { size, grid, explored, stairs, markers } = floor;
  const markCell = (x, y) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    explored[y][x] = true;
    if (x === stairs.x && y === stairs.y && !markers[`${x},${y}`]) {
      markers[`${x},${y}`] = 'stairs';
    }
  };

  // 腳下與四面緊鄰格皆繪入地圖
  markCell(px, py);
  for (const d of DIRS) {
    markCell(px + d.dx, py + d.dy);
  }

  // 朝向視線前方最多看透 2 格直到撞牆
  const fwd = DIRS[dirId];
  for (let step = 1; step <= 2; step++) {
    const tx = px + fwd.dx * step;
    const ty = py + fwd.dy * step;
    markCell(tx, ty);
    if (grid[ty]?.[tx] !== 0) break;
    // 視線通道兩側牆壁也自然繪入
    const left = DIRS[(dirId + 3) % 4];
    const right = DIRS[(dirId + 1) % 4];
    markCell(tx + left.dx, ty + left.dy);
    markCell(tx + right.dx, ty + right.dy);
  }
}
