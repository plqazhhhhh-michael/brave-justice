// 第三階段核心（3.3＋3.4）：第一人稱純 Roguelike 迷宮探索場景
// 含獨立探索 UI、右上角小地圖點擊展開全層大地圖（4 種獨立像素 Icon）、探索中繼選單、
// 每步 1d100 隨機事件與冷卻、中毒紫閃、迷宮商人、樓梯共用存檔彈窗、大黃底「下一層／決戰 Boss」與戰前神秘力量賜福

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';
import { DIRS, generateRoguelikeFloor, revealAround } from '../core/dungeonGen.js';
import { renderFirstPersonDungeon } from '../core/dungeonRenderer.js';
import { drawDemonPortrait } from '../core/portraits.js';
import { writeSave } from '../core/save.js';
import { calcMemberStats, canEquipItem, getEquipmentSlotType } from '../core/partyLogic.js';
import { BALANCE_CONFIG, STATUS_AILMENTS, getNextLevelExp } from '../data/balance.js';
import { STAGES } from '../data/stages.js';
import { ENEMY_JOBS } from '../data/enemies.js';
import { PLAYER_JOB_MAP } from '../data/allies.js';
import { WEAPONS, ARMORS, ACCESSORIES, CONSUMABLES, ITEM_BY_ID } from '../data/equipment.js';

const VIEW_RECT = { x: 10, y: 42, w: 340, h: 282 };
const MINIMAP_RECT = { x: 254, y: 50, w: 88, h: 88 };

const CAMP_MENU = [
  { id: 'items', label: '使用道具（藥水／解異常／歸城煙霧）' },
  { id: 'magic', label: '治癒／淨化魔法（消耗 MP）' },
  { id: 'status', label: '隊伍狀態＆即時換裝（含 SFC 立繪）' },
  { id: 'fullmap', label: '展開全層大地圖（含物件 Icon）' },
  { id: 'resume', label: '返回迷宮探索' },
];

const TRAP_TABLE = [
  { name: '隱藏地刺陷阱', dmgPct: 0.14, ailment: null, desc: '尖銳鐵刺從地板彈出！' },
  { name: '機關落石陷阱', dmgPct: 0.16, ailment: null, desc: '頭頂石塊轟然砸落！' },
  { name: '毒針飛鏢機關', dmgPct: 0.08, ailment: 'poison', desc: '牆縫射出淬毒細針！' },
  { name: '獵人捕獸鐵夾', dmgPct: 0.15, ailment: null, desc: '腳下鐵夾猛然合攏！' },
  { name: '聖堂封魔符文', dmgPct: 0.06, ailment: 'silence', desc: '發光禁魔陣灼傷魔力！' },
];

export class DungeonScene {
  constructor(app) {
    this.app = app;
    this.stage = STAGES[0];
    this.floorNum = 1;
    this.floor = null;
    this.player = { x: 1, y: 1, dir: 1, floor: 1 };

    // 獨立探索子模式（未來第四階段遇敵將由此切換為獨立 BattleScene）
    this.mode = 'explore';
    // 'explore' | 'fullmap' | 'camp_menu' | 'camp_items' | 'camp_item_target' | 'camp_magic' | 'camp_magic_target'
    // | 'camp_status' | 'camp_equip' | 'modal_info' | 'merchant' | 'swirl_encounter' | 'encounter_preview'
    // | 'stairs_save' | 'stairs_choice' | 'boss_blessing' | 'boss_preview'

    this.logs = ['踏入人類陣營迷宮！尋找通往深處的樓梯吧。'];
    this.anim = {
      stepTimer: 0,
      bumpTimer: 0,
      poisonFlash: 0,
      trapFlash: 0,
      swirlProgress: 0,
    };

    // 選單游標與暫存
    this.campCursor = 0;
    this.listCursor = 0;
    this.targetCursor = 0;
    this.statusCursor = 0;
    this.pendingItemId = null;
    this.pendingSpell = null;
    this.modalData = null;
    this.merchantStock = [];
    this.merchantCursor = 0;
    this.encounterEnemies = [];
    this.encounterCursor = 0;
    this.stairsSaveCursor = 0; // 0 = 是, 1 = 否
    this.stairsChoiceCursor = 0; // 0 = 下一層/決戰Boss (大黃底), 1 = 回到城鎮
    this.bossPreviewCursor = 0;
  }

  enterStage(stageId, floorNum = 1, fromStairsSave = false) {
    const found = STAGES.find((s) => s.id === stageId) || STAGES[0];
    this.stage = found;
    this.floorNum = Math.max(1, Math.min(found.floors, floorNum));
    this.floor = generateRoguelikeFloor(found.gridSize);
    this.player = {
      x: this.floor.start.x,
      y: this.floor.start.y,
      dir: this.floor.start.dir,
      floor: this.floorNum,
    };

    // 若是讀取「樓梯共用存檔」，重生成該層後將玩家安全置於樓梯口旁
    if (fromStairsSave) {
      this.player.x = this.floor.stairs.x;
      this.player.y = this.floor.stairs.y;
      for (const d of DIRS) {
        if (this.floor.grid[this.player.y + d.dy]?.[this.player.x + d.dx] === 0) {
          this.player.dir = d.id;
          break;
        }
      }
      this.floor.markers[`${this.floor.stairs.x},${this.floor.stairs.y}`] = 'stairs';
    }

    revealAround(this.floor, this.player.x, this.player.y, this.player.dir);
    this.mode = 'explore';
    this.anim = { stepTimer: 0, bumpTimer: 0, poisonFlash: 0, trapFlash: 0, swirlProgress: 0 };
    this.logs = [
      fromStairsSave
        ? `自樓梯存檔恢復：第${this.stage.id}關 ${this.stage.name} B${this.floorNum}F`
        : `進入第${this.stage.id}關【${this.stage.name}】B${this.floorNum}F（${this.stage.gridSize}×${this.stage.gridSize}）`,
      `隨機迷宮生成完成！目標：尋找樓梯！`,
    ];
    if (fromStairsSave) {
      this.stairsChoiceCursor = 0;
      this.mode = 'stairs_choice';
    }
  }

  onEnter() {
    if (!this.floor) {
      const stg = this.app.gameState?.location?.stageId || 1;
      const flr = this.app.gameState?.location?.floor || 1;
      this.enterStage(stg, flr, false);
    }
  }

  _pushLog(line) {
    this.logs.unshift(line);
    if (this.logs.length > 5) this.logs.length = 5;
  }

  // 支援手機直接點擊右上角局部小地圖展開／收起「全層大地圖」
  handleCanvasTap(lx, ly) {
    if (this.mode === 'explore') {
      if (
        lx >= MINIMAP_RECT.x - 4 &&
        lx <= MINIMAP_RECT.x + MINIMAP_RECT.w + 4 &&
        ly >= MINIMAP_RECT.y - 4 &&
        ly <= MINIMAP_RECT.y + MINIMAP_RECT.h + 4
      ) {
        this.mode = 'fullmap';
      }
    } else if (this.mode === 'fullmap') {
      this.mode = 'explore';
    }
  }

  update(dt) {
    if (this.anim.stepTimer > 0) this.anim.stepTimer = Math.max(0, this.anim.stepTimer - dt);
    if (this.anim.bumpTimer > 0) this.anim.bumpTimer = Math.max(0, this.anim.bumpTimer - dt);
    if (this.anim.poisonFlash > 0) this.anim.poisonFlash = Math.max(0, this.anim.poisonFlash - dt * 2.5);
    if (this.anim.trapFlash > 0) this.anim.trapFlash = Math.max(0, this.anim.trapFlash - dt * 2.5);

    if (this.mode === 'swirl_encounter') {
      this.anim.swirlProgress += dt / 0.55;
      if (this.anim.swirlProgress >= 1) {
        this.anim.swirlProgress = 0;
        this.mode = 'explore';
        this.app.startBattle({
          stage: this.stage,
          isBoss: false,
          dungeonBg: {
            stage: this.stage,
            floor: this.floor,
            player: { ...this.player },
          },
        });
      }
    }
  }

  _tryMove(stepDelta) {
    const fwd = DIRS[this.player.dir];
    const nx = this.player.x + fwd.dx * stepDelta;
    const ny = this.player.y + fwd.dy * stepDelta;
    if (nx <= 0 || ny <= 0 || nx >= this.floor.size - 1 || ny >= this.floor.size - 1 || this.floor.grid[ny][nx] !== 0) {
      this.anim.bumpTimer = 0.18;
      this.app.audio?.playSfx('bump');
      this._pushLog('前方是堅固的牆壁，無法前進！');
      return;
    }

    const wasNewTile = !this.floor.explored[ny][nx];
    this.player.x = nx;
    this.player.y = ny;
    this.anim.stepTimer = 0.14;
    this.app.audio?.playSfx('step');
    revealAround(this.floor, nx, ny, this.player.dir);

    const state = this.app.gameState;
    if (state?.statsLog) state.statsLog.stepsTaken += 1;
    this.floor.floorStats.stepsOnFloor += 1;

    // 1. 檢查中毒走步扣血與紫光閃爍
    this._tickPoisonStep(state);

    // 2. 若踏上樓梯格，優先彈出共用存檔與抉擇視窗
    if (nx === this.floor.stairs.x && ny === this.floor.stairs.y) {
      this.floor.markers[`${nx},${ny}`] = 'stairs';
      this.stairsSaveCursor = 0;
      this.mode = 'stairs_save';
      this.app.audio?.playSfx('stairs');
      this._pushLog(
        this.floorNum >= this.stage.floors
          ? '發現通往 Boss 聖殿的大門！'
          : `發現通往 B${this.floorNum + 1}F 的向下樓梯！`
      );
      return;
    }

    // 3. 每步 1d100 隨機事件擲骰（含冷卻與每層上限）
    this._rollStepEvent(state, wasNewTile);
  }

  _tickPoisonStep(state) {
    if (!state) return;
    let triggered = false;
    for (const m of state.party) {
      if (m.hp <= 0) continue;
      if ((m.ailments || []).includes('poison')) {
        const st = calcMemberStats(m);
        const dmg = Math.max(1, Math.floor(st.maxHp * 0.04));
        m.hp = Math.max(1, m.hp - dmg);
        triggered = true;
      }
    }
    if (triggered) {
      this.anim.poisonFlash = 1.0;
      this.app.audio?.playSfx('poison');
      this._pushLog('【中毒】毒素發作，中毒隊員體力減少了！');
    }
  }

  _rollStepEvent(state, wasNewTile) {
    const cfg = BALANCE_CONFIG.dungeonEvents;
    const fs = this.floor.floorStats;
    fs.cooldownEncounter = Math.max(0, fs.cooldownEncounter - 1);
    fs.cooldownChest = Math.max(0, fs.cooldownChest - 1);
    fs.cooldownTrap = Math.max(0, fs.cooldownTrap - 1);

    const roll = Math.random() * 100; // 0..100 (1d100)
    const maxChests = cfg.chestPerFloorMaxByStage[this.stage.id] || 2;
    const key = `${this.player.x},${this.player.y}`;

    // 區間累計判定：遇敵 12% | 寶箱 4% | 陷阱 2% | 迷宮商人 1.5% | 安全 80.5%
    const tEnc = cfg.encounterChance;
    const tChest = tEnc + cfg.chestChance;
    const tTrap = tChest + cfg.trapChance;
    const tMerch = tTrap + cfg.merchantChance;

    if (roll < tEnc && fs.cooldownEncounter === 0) {
      fs.cooldownEncounter = cfg.cooldowns.encounterSteps;
      this._triggerEncounter();
    } else if (roll >= tEnc && roll < tChest && wasNewTile && fs.cooldownChest === 0 && fs.chestsFound < maxChests) {
      fs.cooldownChest = cfg.cooldowns.chestSteps;
      fs.chestsFound += 1;
      if (state?.statsLog) state.statsLog.chestsOpened += 1;
      this.floor.markers[key] = 'chest';
      this._triggerChest(state);
    } else if (roll >= tChest && roll < tTrap && wasNewTile && fs.cooldownTrap === 0) {
      fs.cooldownTrap = cfg.cooldowns.trapSteps;
      if (state?.statsLog) state.statsLog.trapsTriggered += 1;
      this.floor.markers[key] = 'trap';
      this._triggerTrap(state);
    } else if (
      roll >= tTrap &&
      roll < tMerch &&
      wasNewTile &&
      fs.merchantsFound < cfg.cooldowns.merchantPerFloorMax
    ) {
      fs.merchantsFound += 1;
      if (state?.statsLog) state.statsLog.merchantsMet += 1;
      this.floor.markers[key] = 'merchant';
      this._triggerMerchant();
    }
  }

  _triggerEncounter() {
    // 依當關挑選合法的人類敵人職業隨機混搭 3 人小隊
    const eligible = ENEMY_JOBS.filter((e) => (e.stages || []).includes(this.stage.id));
    const pool = eligible.length > 0 ? eligible : ENEMY_JOBS.slice(0, 10);
    this.encounterEnemies = [];
    for (let i = 0; i < 3; i++) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      this.encounterEnemies.push(picked);
    }
    this.anim.swirlProgress = 0.01;
    this.mode = 'swirl_encounter';
    this.app.audio?.playSfx('encounter');
    this._pushLog(`遭遇人類勇者小隊！${this.encounterEnemies.map((e) => e.name).join('・')}`);
  }

  _triggerChest(state) {
    this.app.audio?.playSfx('chest');
    const r = Math.random();
    const w = BALANCE_CONFIG.dungeonEvents.chestDropWeights;
    let title = '發現迷宮寶箱！';
    let lines = [];

    if (r < w.gold) {
      const gold = Math.round(this.stage.baseGold * (1.6 + Math.random() * 1.4));
      state.gold += gold;
      lines = [`打開沉重的寶箱，獲得 ${gold} G 金幣！`, `目前持有金幣：${state.gold} G`];
      this._pushLog(`【寶箱】獲得 ${gold}G！`);
    } else if (r < w.gold + w.consumable) {
      const items = CONSUMABLES.filter((c) => c.stage <= this.stage.id + 1 && (!c.rare || this.stage.id >= 5));
      const picked = items[Math.floor(Math.random() * items.length)] || CONSUMABLES[0];
      const cur = state.inventory[picked.id] || 0;
      state.inventory[picked.id] = Math.min(BALANCE_CONFIG.maxItemStack, cur + 1);
      lines = [`打開寶箱，獲得「${picked.name}」×1！`, `${picked.desc}`];
      this._pushLog(`【寶箱】獲得道具「${picked.name}」！`);
    } else {
      // 20% 取得當關或高半階武器／防具／裝飾品
      const targetStage = Math.min(6, this.stage.id + (Math.random() < 0.35 ? 1 : 0));
      const eqPool = [
        ...WEAPONS.filter((x) => !x.rare && x.stage === targetStage),
        ...ARMORS.filter((x) => !x.rare && x.stage === targetStage),
        ...ACCESSORIES.filter((x) => x.stage === targetStage),
      ];
      const picked = eqPool[Math.floor(Math.random() * eqPool.length)] || WEAPONS[0];
      state.armory.push(picked.id);
      lines = [
        `發光的寶箱中藏著高階裝備！`,
        `獲得「${picked.name}」（已放入軍備庫）`,
        '按 B 開啟探索選單即可於迷宮內即時換裝！',
      ];
      this._pushLog(`【寶箱】獲得裝備「${picked.name}」！`);
    }

    this.modalData = { title, lines, accent: '#ffe675' };
    this.mode = 'modal_info';
  }

  _triggerTrap(state) {
    const trap = TRAP_TABLE[Math.floor(Math.random() * TRAP_TABLE.length)];
    this.anim.trapFlash = 1.0;

    // 以全隊最高 LUK 判定幸運閃避
    const bestLuk = Math.max(...state.party.map((m) => calcMemberStats(m).luk));
    const dodgeChance = Math.min(0.32, 0.08 + bestLuk * 0.004);
    if (Math.random() < dodgeChance) {
      this.modalData = {
        title: `險些踩中：${trap.name}！`,
        lines: [trap.desc, '幸好隊伍反應敏捷，千鈞一髮閃開了機關！'],
        accent: '#8effb2',
      };
      this._pushLog(`【陷阱】敏捷閃開了「${trap.name}」！`);
      this.mode = 'modal_info';
      return;
    }

    let totalDmg = 0;
    const inflicted = [];
    for (const m of state.party) {
      if (m.hp <= 0) continue;
      const st = calcMemberStats(m);
      const acc = m.equipment?.accessory ? ITEM_BY_ID[m.equipment.accessory] : null;
      let dmg = Math.max(2, Math.round(st.maxHp * trap.dmgPct));
      if (acc?.trapHalf) dmg = Math.max(1, Math.floor(dmg * 0.5));
      m.hp = Math.max(1, m.hp - dmg);
      totalDmg += dmg;

      if (trap.ailment) {
        const isImmune = acc?.immuneAll || (acc?.immune || []).includes(trap.ailment);
        if (!isImmune && !(m.ailments || []).includes(trap.ailment) && Math.random() < 0.55) {
          if (!m.ailments) m.ailments = [];
          m.ailments.push(trap.ailment);
          inflicted.push(`${m.name}(${STATUS_AILMENTS[trap.ailment]?.name})`);
        }
      }
    }

    const lines = [trap.desc, `全隊共受到 ${totalDmg} 點陷阱傷害！`];
    if (inflicted.length > 0) lines.push(`附加異常：${inflicted.join('、')}`);
    this.modalData = { title: `踩中機關：${trap.name}！`, lines, accent: '#ff7b89' };
    this._pushLog(`【陷阱】${trap.name}！全隊共損 ${totalDmg} HP`);
    this.mode = 'modal_info';
  }

  _triggerMerchant() {
    // 依當關進度生成迷宮商人限定補給品＋2 件高半階精選裝備／裝飾品
    const cons = CONSUMABLES.filter((c) => c.stage <= this.stage.id + 1).slice(0, 6);
    const nextStage = Math.min(6, this.stage.id + 1);
    const gearPool = [
      ...WEAPONS.filter((x) => !x.rare && x.stage === nextStage),
      ...ARMORS.filter((x) => !x.rare && x.stage === nextStage),
      ...ACCESSORIES.filter((x) => x.stage === this.stage.id || x.stage === nextStage),
    ];
    const pickedGear = [];
    for (let i = 0; i < 2 && gearPool.length > 0; i++) {
      const idx = Math.floor(Math.random() * gearPool.length);
      pickedGear.push(gearPool.splice(idx, 1)[0]);
    }
    this.merchantStock = [
      ...cons.map((item) => ({ kind: 'consumable', item })),
      ...pickedGear.map((item) => ({ kind: 'gear', item })),
    ];
    this.merchantCursor = 0;
    this.mode = 'merchant';
    this._pushLog('【奇遇】在迷宮深處巧遇神祕的迷宮商人！');
  }

  _getUsableInventory(state) {
    const rows = [];
    for (const [id, qty] of Object.entries(state.inventory || {})) {
      if (qty <= 0) continue;
      const item = ITEM_BY_ID[id];
      if (!item || !item.fieldUsable) continue;
      rows.push({ id, qty, item });
    }
    return rows;
  }

  _getFieldSpells(state) {
    const out = [];
    state.party.forEach((m, memberIdx) => {
      if (m.hp <= 0) return;
      const job = PLAYER_JOB_MAP[m.jobId];
      const allSkills = [...(job?.skills || [])];
      for (const skId of m.inheritedSkills || []) {
        if (!skId) continue;
        for (const j of Object.values(PLAYER_JOB_MAP)) {
          const f = j.skills.find((s) => s.id === skId);
          if (f && !allSkills.some((x) => x.id === f.id)) allSkills.push(f);
        }
      }
      for (const sk of allSkills) {
        if (sk.fieldUsable) {
          out.push({ memberIdx, caster: m, skill: sk });
        }
      }
    });
    return out;
  }

  _applyFieldItem(state, itemId, targetIdx) {
    const item = ITEM_BY_ID[itemId];
    const target = state.party[targetIdx];
    if (!item || !target || (state.inventory[itemId] || 0) <= 0) return;
    const st = calcMemberStats(target);

    if (item.reviveRatio) {
      if (target.hp > 0) {
        this._pushLog(`${target.name} 並未陣亡，無需使用 ${item.name}！`);
        return;
      }
      target.hp = Math.max(1, Math.round(st.maxHp * item.reviveRatio));
      target.ailments = [];
      this._pushLog(`使用「${item.name}」復活了 ${target.name}！`);
    } else if (item.fullRestore) {
      if (target.hp <= 0) {
        this._pushLog(`${target.name} 已陣亡，請先使用復活道具！`);
        return;
      }
      target.hp = st.maxHp;
      target.mp = st.maxMp;
      this._pushLog(`「${item.name}」讓 ${target.name} HP/MP 100% 全滿！`);
    } else if (item.hp) {
      if (target.hp <= 0) {
        this._pushLog(`${target.name} 已陣亡，無法使用回復藥！`);
        return;
      }
      target.hp = Math.min(st.maxHp, target.hp + item.hp);
      this._pushLog(`${target.name} 回復了 ${item.hp} HP！`);
    } else if (item.mp) {
      target.mp = Math.min(st.maxMp, target.mp + item.mp);
      this._pushLog(`${target.name} 回復了 ${item.mp} MP！`);
    } else if (item.cleanseAll) {
      target.ailments = [];
      this._pushLog(`${target.name} 的異常狀態已全部解除！`);
    }

    state.inventory[itemId] -= 1;
    if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
  }

  _applyFieldSpell(state, entry, targetIdx) {
    const { caster, skill } = entry;
    if ((caster.ailments || []).includes('silence')) {
      this._pushLog(`${caster.name} 處於「封魔沉默」，無法施法！`);
      return;
    }
    const cost = skill.mp || 0;
    if (caster.mp < cost) {
      this._pushLog(`${caster.name} MP 不足（需要 ${cost} MP）！`);
      return;
    }

    const casterSt = calcMemberStats(caster);
    const targets = skill.target === 'allyAll' ? state.party : [state.party[targetIdx]];

    if (skill.type === 'revive') {
      const t = targets[0];
      if (!t || t.hp > 0) {
        this._pushLog('該隊員並未陣亡！');
        return;
      }
      const tst = calcMemberStats(t);
      t.hp = Math.max(1, Math.round(tst.maxHp * (skill.ratio || 0.75)));
      t.ailments = [];
      caster.mp -= cost;
      this._pushLog(`${caster.name} 施放「${skill.name}」復活了 ${t.name}！`);
      return;
    }

    caster.mp -= cost;
    for (const t of targets) {
      if (!t || t.hp <= 0) continue;
      const tst = calcMemberStats(t);
      if (skill.type === 'heal') {
        const healAmt = Math.round((skill.power || 36) + casterSt.healPower);
        t.hp = Math.min(tst.maxHp, t.hp + healAmt);
        if (skill.cleanse) t.ailments = [];
      } else if (skill.type === 'cleanse') {
        t.ailments = [];
      }
    }
    this._pushLog(`${caster.name} 施放了「${skill.name}」！`);
  }

  // 第三階段遇敵過渡：快速模擬擊退獲得 EXP/JP/金幣（第四階段將直接切入完整正統 DQ 戰鬥場景）
  _resolveQuickVictory(state) {
    const goldGain = Math.round(this.stage.baseGold * (0.9 + Math.random() * 0.4));
    state.gold += goldGain;
    if (state.statsLog) state.statsLog.battlesWon += 1;

    const leveled = [];
    for (const m of state.party) {
      if (m.hp <= 0) continue; // 陣亡同伴不獲 EXP/JP
      const expMult = m.isProtagonist ? BALANCE_CONFIG.protagonist.expMultiplier : 1;
      const jpMult = m.isProtagonist ? BALANCE_CONFIG.protagonist.jpMultiplier : 1;
      m.exp = (m.exp || 0) + Math.round(this.stage.baseExp * expMult);
      if (!m.jobJp) m.jobJp = {};
      m.jobJp[m.jobId] = (m.jobJp[m.jobId] || 0) + Math.round(this.stage.baseJp * jpMult);

      // 升級判定（依企劃規則：升級只增上限、不回滿 HP/MP）
      while (m.level < BALANCE_CONFIG.maxLevel && m.exp >= getNextLevelExp(m.level)) {
        m.exp -= getNextLevelExp(m.level);
        m.level += 1;
        m.baseStats.maxHp += 6;
        m.baseStats.maxMp += 3;
        m.baseStats.str += 2;
        m.baseStats.vit += 2;
        m.baseStats.int += 2;
        m.baseStats.mnd += 1;
        m.baseStats.agi += 1;
        m.baseStats.luk += 1;
        leveled.push(`${m.name}→Lv.${m.level}`);
      }

      // ★ MASTER 檢查
      const job = PLAYER_JOB_MAP[m.jobId];
      const needJp = BALANCE_CONFIG.jpMasterThreshold[job?.tier || 1] || 100;
      if (job && m.jobJp[m.jobId] >= needJp && !(m.masteredJobs || []).includes(job.id)) {
        if (!m.masteredJobs) m.masteredJobs = [];
        m.masteredJobs.push(job.id);
        if (!m.masterStatBonuses) m.masterStatBonuses = { hp: 0, mp: 0, str: 0, vit: 0, int: 0, mnd: 0, agi: 0, luk: 0 };
        for (const [k, v] of Object.entries(job.masterBonus || {})) {
          m.masterStatBonuses[k] = (m.masterStatBonuses[k] || 0) + v;
        }
        this._pushLog(`★ ${m.name} 修滿【${job.name}】達成 MASTER！`);
      }
    }

    this._pushLog(`擊退人類小隊！獲 ${goldGain}G｜EXP+${this.stage.baseExp} JP+${this.stage.baseJp}`);
    if (leveled.length > 0) this._pushLog(`升級！${leveled.join('、')}（上限提升）`);
    this.mode = 'explore';
  }

  _performBossBlessing(state) {
    for (const m of state.party) {
      const st = calcMemberStats(m);
      m.hp = st.maxHp;
      m.mp = st.maxMp;
      m.ailments = [];
    }
    this._pushLog('神秘的力量賜福你，全隊恢復到精力充沛！');
    this.mode = 'boss_blessing';
  }

  _completeStageBossPreview(state) {
    if (!state.clearedBosses) state.clearedBosses = [];
    const boss = this._getStageBoss(state);
    if (!state.clearedBosses.includes(boss.id)) {
      state.clearedBosses.push(boss.id);
    }
    if (this.stage.id < 6 && state.unlockedStage <= this.stage.id) {
      state.unlockedStage = this.stage.id + 1;
    }
    state.gold += boss.gold || 200;
    writeSave(state, { type: 'church', stageId: state.unlockedStage, floor: 1 });
    this.app.refreshSavePreview();
    this.app.setScene('town');
    this.app.scenes.town.banner =
      this.stage.id < 6
        ? `擊破第${this.stage.id}關 Boss！第${this.stage.id + 1}關傳送門已點亮！`
        : '恭喜制霸第 6 大關王都！（完整 Boss 戰於第四階段登場）';
  }

  _getStageBoss(state) {
    const hero = state?.party?.[0];
    if (this.stage.id === 6 && hero?.jobId === 'lord_of_demon_realm' && this.stage.trueBoss) {
      return this.stage.trueBoss;
    }
    return this.stage.boss;
  }

  handleCommand(key) {
    const state = this.app.gameState;
    if (!state) return;

    if (this.mode === 'swirl_encounter') return;

    if (this.mode === 'explore') {
      if (key === 'UP') {
        this._tryMove(1);
      } else if (key === 'DOWN') {
        this._tryMove(-1);
      } else if (key === 'LEFT') {
        this.player.dir = (this.player.dir + 3) % 4;
        revealAround(this.floor, this.player.x, this.player.y, this.player.dir);
      } else if (key === 'RIGHT') {
        this.player.dir = (this.player.dir + 1) % 4;
        revealAround(this.floor, this.player.x, this.player.y, this.player.dir);
      } else if (key === 'CANCEL') {
        this.campCursor = 0;
        this.mode = 'camp_menu';
      } else if (key === 'CONFIRM') {
        // 若正站在樓梯上，按 A 直接再次叫出樓梯選單
        if (this.player.x === this.floor.stairs.x && this.player.y === this.floor.stairs.y) {
          this.stairsSaveCursor = 0;
          this.mode = 'stairs_save';
        }
      }
      return;
    }

    if (this.mode === 'fullmap') {
      if (key === 'CANCEL' || key === 'CONFIRM') {
        this.mode = 'explore';
      }
      return;
    }

    if (this.mode === 'modal_info') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        this.modalData = null;
        this.mode = 'explore';
      }
      return;
    }

    if (this.mode === 'camp_menu') {
      if (key === 'CANCEL') {
        this.mode = 'explore';
        return;
      }
      if (key === 'UP') this.campCursor = (this.campCursor + CAMP_MENU.length - 1) % CAMP_MENU.length;
      else if (key === 'DOWN') this.campCursor = (this.campCursor + 1) % CAMP_MENU.length;
      else if (key === 'CONFIRM') {
        const id = CAMP_MENU[this.campCursor].id;
        if (id === 'resume') this.mode = 'explore';
        else if (id === 'fullmap') this.mode = 'fullmap';
        else if (id === 'items') {
          this.listCursor = 0;
          this.mode = 'camp_items';
        } else if (id === 'magic') {
          this.listCursor = 0;
          this.mode = 'camp_magic';
        } else if (id === 'status') {
          this.statusCursor = 0;
          this.mode = 'camp_status';
        }
      }
      return;
    }

    if (this.mode === 'camp_items') {
      const items = this._getUsableInventory(state);
      if (key === 'CANCEL') {
        this.mode = 'camp_menu';
        return;
      }
      if (items.length === 0) return;
      if (key === 'UP') this.listCursor = (this.listCursor + items.length - 1) % items.length;
      else if (key === 'DOWN') this.listCursor = (this.listCursor + 1) % items.length;
      else if (key === 'CONFIRM') {
        const chosen = items[this.listCursor];
        if (chosen.item.escapeDungeon) {
          state.inventory[chosen.id] -= 1;
          if (state.inventory[chosen.id] <= 0) delete state.inventory[chosen.id];
          this.app.setScene('town');
          this.app.scenes.town.banner = '使用「歸城煙霧」安全返回了魔族據點！';
          return;
        }
        this.pendingItemId = chosen.id;
        this.targetCursor = 0;
        this.mode = 'camp_item_target';
      }
      return;
    }

    if (this.mode === 'camp_item_target') {
      if (key === 'CANCEL') {
        this.mode = 'camp_items';
        return;
      }
      const len = state.party.length;
      if (key === 'UP' || key === 'LEFT') this.targetCursor = (this.targetCursor + len - 1) % len;
      else if (key === 'DOWN' || key === 'RIGHT') this.targetCursor = (this.targetCursor + 1) % len;
      else if (key === 'CONFIRM') {
        this._applyFieldItem(state, this.pendingItemId, this.targetCursor);
        const rem = this._getUsableInventory(state);
        this.listCursor = Math.min(this.listCursor, Math.max(0, rem.length - 1));
        this.mode = 'camp_items';
      }
      return;
    }

    if (this.mode === 'camp_magic') {
      const spells = this._getFieldSpells(state);
      if (key === 'CANCEL') {
        this.mode = 'camp_menu';
        return;
      }
      if (spells.length === 0) return;
      if (key === 'UP') this.listCursor = (this.listCursor + spells.length - 1) % spells.length;
      else if (key === 'DOWN') this.listCursor = (this.listCursor + 1) % spells.length;
      else if (key === 'CONFIRM') {
        const chosen = spells[this.listCursor];
        if (chosen.skill.target === 'allyAll') {
          this._applyFieldSpell(state, chosen, 0);
        } else {
          this.pendingSpell = chosen;
          this.targetCursor = 0;
          this.mode = 'camp_magic_target';
        }
      }
      return;
    }

    if (this.mode === 'camp_magic_target') {
      if (key === 'CANCEL') {
        this.mode = 'camp_magic';
        return;
      }
      const len = state.party.length;
      if (key === 'UP' || key === 'LEFT') this.targetCursor = (this.targetCursor + len - 1) % len;
      else if (key === 'DOWN' || key === 'RIGHT') this.targetCursor = (this.targetCursor + 1) % len;
      else if (key === 'CONFIRM') {
        this._applyFieldSpell(state, this.pendingSpell, this.targetCursor);
        this.mode = 'camp_magic';
      }
      return;
    }

    if (this.mode === 'camp_status') {
      if (key === 'CANCEL') {
        this.mode = 'camp_menu';
        return;
      }
      const len = state.party.length;
      if (key === 'LEFT' || key === 'UP') this.statusCursor = (this.statusCursor + len - 1) % len;
      else if (key === 'RIGHT' || key === 'DOWN') this.statusCursor = (this.statusCursor + 1) % len;
      else if (key === 'CONFIRM') {
        this.listCursor = 0;
        this.mode = 'camp_equip';
      }
      return;
    }

    if (this.mode === 'camp_equip') {
      const m = state.party[this.statusCursor] || state.party[0];
      const fitItems = state.armory
        .map((id, idx) => ({ id, idx, item: ITEM_BY_ID[id] }))
        .filter((x) => x.item && canEquipItem(m, x.item));
      if (key === 'CANCEL') {
        this.mode = 'camp_status';
        return;
      }
      if (fitItems.length === 0) return;
      if (key === 'UP') this.listCursor = (this.listCursor + fitItems.length - 1) % fitItems.length;
      else if (key === 'DOWN') this.listCursor = (this.listCursor + 1) % fitItems.length;
      else if (key === 'CONFIRM') {
        const chosen = fitItems[this.listCursor];
        const slot = getEquipmentSlotType(chosen.id);
        const prev = m.equipment[slot];
        state.armory.splice(chosen.idx, 1);
        if (prev) state.armory.push(prev);
        m.equipment[slot] = chosen.id;
        this._pushLog(`${m.name} 裝備了「${chosen.item.name}」！`);
        this.listCursor = 0;
      }
      return;
    }

    if (this.mode === 'merchant') {
      if (key === 'CANCEL') {
        this.mode = 'explore';
        return;
      }
      const len = this.merchantStock.length;
      if (len === 0) return;
      if (key === 'UP') this.merchantCursor = (this.merchantCursor + len - 1) % len;
      else if (key === 'DOWN') this.merchantCursor = (this.merchantCursor + 1) % len;
      else if (key === 'CONFIRM') {
        const entry = this.merchantStock[this.merchantCursor];
        if (state.gold < entry.item.price) {
          this._pushLog(`金幣不足！需要 ${entry.item.price}G`);
          return;
        }
        state.gold -= entry.item.price;
        if (entry.kind === 'consumable') {
          state.inventory[entry.item.id] = Math.min(BALANCE_CONFIG.maxItemStack, (state.inventory[entry.item.id] || 0) + 1);
          this._pushLog(`向迷宮商人購入「${entry.item.name}」！`);
        } else {
          state.armory.push(entry.item.id);
          this.merchantStock.splice(this.merchantCursor, 1);
          this.merchantCursor = Math.min(this.merchantCursor, Math.max(0, this.merchantStock.length - 1));
          this._pushLog(`向迷宮商人購入稀有裝備「${entry.item.name}」！`);
        }
      }
      return;
    }

    if (this.mode === 'encounter_preview') {
      if (key === 'UP' || key === 'DOWN' || key === 'LEFT' || key === 'RIGHT') {
        this.encounterCursor = this.encounterCursor === 0 ? 1 : 0;
      } else if (key === 'CANCEL') {
        this._pushLog('隊伍成功脫離了人類小隊！');
        this.mode = 'explore';
      } else if (key === 'CONFIRM') {
        if (this.encounterCursor === 0) {
          this._resolveQuickVictory(state);
        } else {
          this._pushLog('隊伍成功撤退脫離了戰鬥！');
          this.mode = 'explore';
        }
      }
      return;
    }

    if (this.mode === 'stairs_save') {
      if (key === 'LEFT' || key === 'RIGHT' || key === 'UP' || key === 'DOWN') {
        this.stairsSaveCursor = this.stairsSaveCursor === 0 ? 1 : 0;
      } else if (key === 'CANCEL') {
        this.mode = 'explore';
      } else if (key === 'CONFIRM') {
        if (this.stairsSaveCursor === 0) {
          const res = writeSave(state, { type: 'stairs', stageId: this.stage.id, floor: this.floorNum });
          this.app.refreshSavePreview();
          this._pushLog(res.ok ? `已於 B${this.floorNum}F 樓梯完成共用存檔！` : '存檔失敗');
        }
        this.stairsChoiceCursor = 0;
        this.mode = 'stairs_choice';
      }
      return;
    }

    if (this.mode === 'stairs_choice') {
      if (key === 'UP' || key === 'DOWN' || key === 'LEFT' || key === 'RIGHT') {
        this.stairsChoiceCursor = this.stairsChoiceCursor === 0 ? 1 : 0;
      } else if (key === 'CANCEL') {
        this.mode = 'explore';
      } else if (key === 'CONFIRM') {
        if (this.stairsChoiceCursor === 0) {
          if (this.floorNum < this.stage.floors) {
            this.enterStage(this.stage.id, this.floorNum + 1, false);
          } else {
            this._performBossBlessing(state);
          }
        } else {
          this.app.setScene('town');
          this.app.scenes.town.banner = `已自第${this.stage.id}關 B${this.floorNum}F 安全返回魔族據點！`;
        }
      }
      return;
    }

    if (this.mode === 'boss_blessing') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        this.mode = 'explore';
        this.app.startBattle({
          stage: this.stage,
          isBoss: true,
        });
      }
      return;
    }

    if (this.mode === 'boss_preview') {
      if (key === 'UP' || key === 'DOWN' || key === 'LEFT' || key === 'RIGHT') {
        this.bossPreviewCursor = this.bossPreviewCursor === 0 ? 1 : 0;
      } else if (key === 'CANCEL') {
        this.mode = 'explore';
      } else if (key === 'CONFIRM') {
        if (this.bossPreviewCursor === 0) {
          this._completeStageBossPreview(state);
        } else {
          this.mode = 'explore';
        }
      }
    }
  }

  // ===== 像素 Icon 繪製（全層大地圖專用：寶箱／陷阱／樓梯／迷宮商人／玩家朝向箭頭） =====
  _drawMapMarkerIcon(ctx, type, cx, cy, sz) {
    const r = Math.max(3, Math.floor(sz * 0.38));
    if (type === 'chest') {
      // 金色寶箱 Icon
      ctx.fillStyle = '#2e1a02';
      ctx.fillRect(cx - r, cy - r + 1, r * 2, r * 2 - 1);
      ctx.fillStyle = '#ffcf40';
      ctx.fillRect(cx - r + 1, cy - r + 2, r * 2 - 2, r * 2 - 3);
      ctx.fillStyle = '#8c5200';
      ctx.fillRect(cx - r + 1, cy, r * 2 - 2, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, cy - 1, 2, 2);
    } else if (type === 'trap') {
      // 鮮紅尖刺／紅叉陷阱 Icon
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(cx - r, cy - r, 2, 2);
      ctx.fillRect(cx + r - 2, cy - r, 2, 2);
      ctx.fillRect(cx - 1, cy - 1, 3, 3);
      ctx.fillRect(cx - r, cy + r - 2, 2, 2);
      ctx.fillRect(cx + r - 2, cy + r - 2, 2, 2);
      ctx.fillStyle = '#ffd1d9';
      ctx.fillRect(cx, cy, 1, 1);
    } else if (type === 'stairs') {
      // 向下樓梯階梯 Icon（亮青白）
      ctx.fillStyle = '#091426';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#7ef2ff';
      ctx.fillRect(cx - r + 1, cy - r + 1, r * 2 - 2, 2);
      ctx.fillRect(cx - r + 2, cy - 1, r * 2 - 3, 2);
      ctx.fillRect(cx - r + 4, cy + 2, r * 2 - 5, 2);
    } else if (type === 'merchant') {
      // 翠綠迷宮商人錢袋 Icon
      ctx.fillStyle = '#0c2e1c';
      ctx.fillRect(cx - r, cy - r + 1, r * 2, r * 2 - 1);
      ctx.fillStyle = '#52f29c';
      ctx.fillRect(cx - r + 1, cy - r + 2, r * 2 - 2, r * 2 - 3);
      ctx.fillStyle = '#ffe878';
      ctx.fillRect(cx - 1, cy - r + 1, 3, 2);
    }
  }

  _drawPlayerArrow(ctx, cx, cy, dirId, radius) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((dirId * Math.PI) / 2);
    ctx.fillStyle = '#090b14';
    ctx.beginPath();
    ctx.moveTo(0, -radius - 1);
    ctx.lineTo(radius + 1, radius + 1);
    ctx.lineTo(0, radius * 0.45);
    ctx.lineTo(-radius - 1, radius + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffe84d';
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, radius);
    ctx.lineTo(0, radius * 0.4);
    ctx.lineTo(-radius, radius);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 右上角常駐 5×5 局部自動繪圖小地圖（支援點擊展開全圖）
  _renderMiniMap(ctx) {
    const { x, y, w, h } = MINIMAP_RECT;
    drawSfcWindow(ctx, x, y, w, h, { fillTop: '#0d1533', fillBot: '#060a1c', highlight: true, alpha: 0.86 });

    const pad = 6;
    const cells = 5;
    const cellSz = Math.floor((w - pad * 2) / cells);
    const ox = x + Math.floor((w - cellSz * cells) / 2);
    const oy = y + 5;

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const gx = this.player.x + dx;
        const gy = this.player.y + dy;
        const rx = ox + (dx + 2) * cellSz;
        const ry = oy + (dy + 2) * cellSz;

        if (gx < 0 || gy < 0 || gx >= this.floor.size || gy >= this.floor.size || !this.floor.explored[gy][gx]) {
          ctx.fillStyle = '#070914';
          ctx.fillRect(rx, ry, cellSz - 1, cellSz - 1);
          continue;
        }
        const isWall = this.floor.grid[gy][gx] !== 0;
        ctx.fillStyle = isWall ? '#414c70' : '#1b2c59';
        ctx.fillRect(rx, ry, cellSz - 1, cellSz - 1);

        const mk = this.floor.markers[`${gx},${gy}`];
        if (mk) {
          this._drawMapMarkerIcon(ctx, mk, rx + Math.floor(cellSz / 2), ry + Math.floor(cellSz / 2), cellSz);
        }
      }
    }

    // 玩家置中朝向箭頭
    const pcx = ox + 2 * cellSz + Math.floor(cellSz / 2);
    const pcy = oy + 2 * cellSz + Math.floor(cellSz / 2);
    this._drawPlayerArrow(ctx, pcx, pcy, this.player.dir, Math.max(4, Math.floor(cellSz * 0.36)));

    // 底部小標籤提示可點擊展開全圖
    ctx.fillStyle = 'rgba(8, 10, 24, 0.82)';
    ctx.fillRect(x + 3, y + h - 16, w - 6, 13);
    drawPixelText(ctx, '點擊看全圖', x + w / 2, y + h - 14, {
      size: 9,
      color: '#ffe878',
      align: 'center',
      bold: false,
    });
  }

  _renderFullMapModal(ctx) {
    ctx.fillStyle = 'rgba(4, 5, 14, 0.90)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    drawSfcWindow(ctx, 10, 10, 340, 36, { fillTop: '#24143b', fillBot: '#120921', highlight: true });
    drawPixelText(
      ctx,
      `全層大地圖・第${this.stage.id}關 ${this.stage.name} B${this.floorNum}F`,
      SCREEN_W / 2,
      20,
      { size: 13, color: '#ffe675', align: 'center' }
    );

    const boxX = 10;
    const boxY = 54;
    const boxW = 340;
    const boxH = 352;
    drawSfcWindow(ctx, boxX, boxY, boxW, boxH, { fillTop: '#0c1229', fillBot: '#050814' });

    const size = this.floor.size;
    const cellSz = Math.floor(316 / size);
    const mapPx = cellSz * size;
    const ox = boxX + Math.floor((boxW - mapPx) / 2);
    const oy = boxY + Math.floor((boxH - mapPx) / 2);

    for (let gy = 0; gy < size; gy++) {
      for (let gx = 0; gx < size; gx++) {
        const rx = ox + gx * cellSz;
        const ry = oy + gy * cellSz;
        if (!this.floor.explored[gy][gx]) {
          // 未探索迷霧
          ctx.fillStyle = '#070812';
          ctx.fillRect(rx, ry, cellSz, cellSz);
          ctx.fillStyle = '#101428';
          ctx.fillRect(rx + 1, ry + 1, Math.max(1, cellSz - 2), Math.max(1, cellSz - 2));
          continue;
        }
        const isWall = this.floor.grid[gy][gx] !== 0;
        ctx.fillStyle = isWall ? '#4c577d' : '#1f366e';
        ctx.fillRect(rx, ry, cellSz, cellSz);
        if (!isWall) {
          ctx.strokeStyle = 'rgba(130, 165, 240, 0.2)';
          ctx.lineWidth = 1;
          ctx.strokeRect(rx + 0.5, ry + 0.5, cellSz - 1, cellSz - 1);
        }
        const mk = this.floor.markers[`${gx},${gy}`];
        if (mk) {
          this._drawMapMarkerIcon(ctx, mk, rx + Math.floor(cellSz / 2), ry + Math.floor(cellSz / 2), cellSz);
        }
      }
    }

    // 玩家位置與朝向箭頭
    const pcx = ox + this.player.x * cellSz + Math.floor(cellSz / 2);
    const pcy = oy + this.player.y * cellSz + Math.floor(cellSz / 2);
    this._drawPlayerArrow(ctx, pcx, pcy, this.player.dir, Math.max(4, Math.floor(cellSz * 0.42)));

    // 下方獨立像素 Icon 圖例說明
    drawSfcWindow(ctx, 10, 414, 340, 96, { fillTop: '#141730', fillBot: '#080a17' });
    drawPixelText(ctx, `尺寸：${size}×${size}｜座標：(${this.player.x}, ${this.player.y}) 朝向：${DIRS[this.player.dir].name}`, 22, 426, {
      size: 12,
      color: '#9cebff',
      bold: false,
    });

    const legend = [
      { type: 'stairs', label: '樓梯 / Boss門', x: 26, y: 458 },
      { type: 'chest', label: '已發現寶箱', x: 186, y: 458 },
      { type: 'trap', label: '已觸發陷阱', x: 26, y: 484 },
      { type: 'merchant', label: '迷宮商人', x: 186, y: 484 },
    ];
    for (const lg of legend) {
      this._drawMapMarkerIcon(ctx, lg.type, lg.x, lg.y + 6, 16);
      drawPixelText(ctx, lg.label, lg.x + 14, lg.y, { size: 12, color: '#e8eeff', bold: false });
    }

    drawSfcWindow(ctx, 10, 518, 340, 32, { fillTop: '#1a112b', fillBot: '#0b0714' });
    drawPixelText(ctx, '點擊畫面或按 A／B 返回第一人稱探索', SCREEN_W / 2, 527, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }

  _drawBar(ctx, x, y, w, h, ratio, color) {
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = '#05070f';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#151b33';
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * clamped), h - 2);
  }

  _renderPartyBar(ctx, state) {
    const cardW = 110;
    const cardY = 332;
    const cardH = 80;
    for (let i = 0; i < 3; i++) {
      const x = 10 + i * 115;
      const m = state.party[i];
      drawSfcWindow(ctx, x, cardY, cardW, cardH, {
        fillTop: m ? '#121d42' : '#0f101f',
        fillBot: '#070a18',
        highlight: Boolean(m && (m.hp <= 0 || (m.ailments && m.ailments.length > 0))),
        alpha: 0.94,
      });
      if (!m) {
        drawPixelText(ctx, '空位', x + cardW / 2, cardY + 32, { size: 12, color: '#5b6687', align: 'center', bold: false });
        continue;
      }
      const st = calcMemberStats(m);
      drawDemonPortrait(ctx, m.jobId, x + 7, cardY + 8, 36, { highlight: m.isProtagonist });
      drawPixelText(ctx, m.name.slice(0, 4), x + 47, cardY + 8, {
        size: 12,
        color: m.hp <= 0 ? '#ff6b7a' : m.isProtagonist ? '#ffe675' : '#e8f0ff',
      });
      // 顯示異常徽章（毒/麻/盲/封）或等級
      const ail = (m.ailments || [])[0];
      if (ail && STATUS_AILMENTS[ail]) {
        drawPixelText(ctx, `[${STATUS_AILMENTS[ail].icon}] Lv${m.level}`, x + 47, cardY + 25, {
          size: 10,
          color: STATUS_AILMENTS[ail].color,
        });
      } else {
        drawPixelText(ctx, `Lv${m.level}`, x + 47, cardY + 25, { size: 11, color: '#9ad8ff', bold: false });
      }
      drawPixelText(ctx, `HP ${m.hp}/${st.maxHp}`, x + 7, cardY + 47, {
        size: 10,
        color: m.hp <= 0 ? '#ff6b7a' : '#8affb0',
        bold: false,
      });
      this._drawBar(ctx, x + 7, cardY + 60, cardW - 14, 4, m.hp / Math.max(1, st.maxHp), m.hp <= 0 ? '#ff4d6d' : '#4de88a');
      drawPixelText(ctx, `MP ${m.mp}/${st.maxMp}`, x + 7, cardY + 66, {
        size: 9,
        color: '#8ae3ff',
        bold: false,
      });
    }
  }

  _renderCampOverlays(ctx, state) {
    ctx.fillStyle = 'rgba(4, 5, 14, 0.78)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    if (this.mode === 'camp_menu') {
      drawSfcWindow(ctx, 20, 124, 320, 232, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, '【迷宮探索中繼選單】', SCREEN_W / 2, 138, { size: 15, color: '#ffe675', align: 'center' });
      CAMP_MENU.forEach((item, idx) => {
        const y = 172 + idx * 34;
        const sel = idx === this.campCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(28, y - 4, 304, 26);
          drawPixelText(ctx, '▶', 32, y, { size: 13, color: '#ffe159' });
        }
        drawPixelText(ctx, item.label, 52, y, { size: 13, color: sel ? '#fff2a6' : '#e6ecff', bold: sel });
      });
      return;
    }

    if (this.mode === 'camp_items' || this.mode === 'camp_item_target') {
      const items = this._getUsableInventory(state);
      drawSfcWindow(ctx, 14, 70, 332, 234, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, '【使用背包道具】（B 返回）', 26, 84, { size: 14, color: '#ffe675' });
      if (items.length === 0) {
        drawPixelText(ctx, '背包內目前沒有迷宮可用道具', SCREEN_W / 2, 174, { size: 13, color: '#8f9bb8', align: 'center', bold: false });
      } else {
        const win = 6;
        const start = Math.max(0, Math.min(this.listCursor - 2, Math.max(0, items.length - win)));
        for (let i = 0; i < win; i++) {
          const idx = start + i;
          if (idx >= items.length) break;
          const it = items[idx];
          const y = 116 + i * 30;
          const sel = idx === this.listCursor;
          if (sel) {
            ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
            ctx.fillRect(22, y - 4, 316, 24);
            drawPixelText(ctx, '▶', 26, y, { size: 13, color: '#ffe159' });
          }
          drawPixelText(ctx, `${it.item.name}  x${it.qty}`, 44, y, { size: 13, color: sel ? '#fff2a6' : '#e6ecff', bold: sel });
          drawPixelText(ctx, it.item.desc.slice(0, 12), 334, y + 1, { size: 11, color: '#9ee8ff', align: 'right', bold: false });
        }
      }

      if (this.mode === 'camp_item_target') {
        drawSfcWindow(ctx, 30, 320, 300, 152, { highlight: true, alpha: 0.97 });
        drawPixelText(ctx, `選擇「${ITEM_BY_ID[this.pendingItemId]?.name}」對象：`, 44, 334, { size: 13, color: '#ffe675' });
        state.party.forEach((m, idx) => {
          const y = 366 + idx * 32;
          const st = calcMemberStats(m);
          const sel = idx === this.targetCursor;
          if (sel) {
            ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
            ctx.fillRect(38, y - 4, 284, 26);
            drawPixelText(ctx, '▶', 42, y, { size: 13, color: '#ffe159' });
          }
          drawPixelText(ctx, `${m.name}  HP ${m.hp}/${st.maxHp} MP ${m.mp}/${st.maxMp}`, 62, y, {
            size: 12,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
        });
      }
      return;
    }

    if (this.mode === 'camp_magic' || this.mode === 'camp_magic_target') {
      const spells = this._getFieldSpells(state);
      drawSfcWindow(ctx, 14, 70, 332, 234, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, '【非戰鬥治癒／淨化魔法】（B 返回）', 26, 84, { size: 14, color: '#9cf5ff' });
      if (spells.length === 0) {
        drawPixelText(ctx, '目前隊伍沒有可於迷宮施放的治癒或淨化技', SCREEN_W / 2, 166, {
          size: 12,
          color: '#9aa6c7',
          align: 'center',
          bold: false,
        });
        drawPixelText(ctx, '（可於暗影酒場招募「治癒史萊姆」等輔助同伴）', SCREEN_W / 2, 194, {
          size: 11,
          color: '#7682a6',
          align: 'center',
          bold: false,
        });
      } else {
        spells.slice(0, 6).forEach((sp, idx) => {
          const y = 116 + idx * 30;
          const sel = idx === this.listCursor;
          if (sel) {
            ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
            ctx.fillRect(22, y - 4, 316, 24);
            drawPixelText(ctx, '▶', 26, y, { size: 13, color: '#ffe159' });
          }
          drawPixelText(ctx, `[${sp.caster.name}] ${sp.skill.name}`, 44, y, {
            size: 13,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
          drawPixelText(ctx, `MP${sp.skill.mp}`, 334, y, {
            size: 12,
            color: sp.caster.mp >= sp.skill.mp ? '#8ae3ff' : '#ff7b89',
            align: 'right',
            bold: false,
          });
        });
      }

      if (this.mode === 'camp_magic_target' && this.pendingSpell) {
        drawSfcWindow(ctx, 30, 320, 300, 152, { highlight: true, alpha: 0.97 });
        drawPixelText(ctx, `選擇「${this.pendingSpell.skill.name}」施法對象：`, 44, 334, { size: 13, color: '#ffe675' });
        state.party.forEach((m, idx) => {
          const y = 366 + idx * 32;
          const st = calcMemberStats(m);
          const sel = idx === this.targetCursor;
          if (sel) {
            ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
            ctx.fillRect(38, y - 4, 284, 26);
            drawPixelText(ctx, '▶', 42, y, { size: 13, color: '#ffe159' });
          }
          drawPixelText(ctx, `${m.name}  HP ${m.hp}/${st.maxHp}`, 62, y, {
            size: 13,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
        });
      }
      return;
    }

    if (this.mode === 'camp_status' || this.mode === 'camp_equip') {
      const m = state.party[this.statusCursor] || state.party[0];
      const job = PLAYER_JOB_MAP[m.jobId];
      const st = calcMemberStats(m);

      drawSfcWindow(ctx, 10, 14, 340, 34, { fillTop: '#24143b', fillBot: '#120921', highlight: true });
      drawPixelText(
        ctx,
        `隊伍狀態 (${this.statusCursor + 1}/${state.party.length})  ◀▶切換 A換裝 B返回`,
        SCREEN_W / 2,
        24,
        { size: 12, color: '#ffe675', align: 'center' }
      );

      drawSfcWindow(ctx, 10, 56, 340, 138, { alpha: 0.96 });
      drawDemonPortrait(ctx, m.jobId, 20, 68, 112, { highlight: m.isProtagonist });
      drawPixelText(ctx, m.name, 144, 68, { size: 16, color: '#fff3a8' });
      drawPixelText(ctx, `Lv.${m.level}  ${job?.name}`, 144, 92, { size: 13, color: '#9ee8ff', bold: false });
      drawPixelText(ctx, `HP ${m.hp}/${st.maxHp}  MP ${m.mp}/${st.maxMp}`, 144, 118, { size: 12, color: '#8effb2', bold: false });
      drawPixelText(ctx, `ATK:${st.atk} DEF:${st.def}`, 144, 142, { size: 12, color: '#ffe575', bold: false });
      drawPixelText(ctx, `MATK:${st.matk} MDEF:${st.mdef}`, 144, 162, { size: 12, color: '#cde6ff', bold: false });

      if (this.mode === 'camp_status') {
        drawSfcWindow(ctx, 10, 202, 340, 180, { fillTop: '#16122c', fillBot: '#090717', alpha: 0.96 });
        const wpn = m.equipment?.weapon ? ITEM_BY_ID[m.equipment.weapon]?.name : '（未裝備）';
        const arm = m.equipment?.armor ? ITEM_BY_ID[m.equipment.armor]?.name : '（未裝備）';
        const acc = m.equipment?.accessory ? ITEM_BY_ID[m.equipment.accessory]?.name : '（未裝備）';
        drawPixelText(ctx, `武器：${wpn}`, 22, 218, { size: 13, color: '#ffd89e', bold: false });
        drawPixelText(ctx, `防具：${arm}`, 22, 246, { size: 13, color: '#a8dcff', bold: false });
        drawPixelText(ctx, `飾品：${acc}`, 22, 274, { size: 13, color: '#d9b8ff', bold: false });
        drawPixelText(ctx, `軍備庫共有 ${state.armory.length} 件備用裝備`, 22, 314, { size: 12, color: '#9ee8ff', bold: false });
        drawPixelText(ctx, '按「A 確定」立即於迷宮內更換三格裝備！', 22, 344, { size: 12, color: '#ffe675', bold: false });
      } else {
        const fitItems = state.armory
          .map((id, idx) => ({ id, idx, item: ITEM_BY_ID[id] }))
          .filter((x) => x.item && canEquipItem(m, x.item));
        drawSfcWindow(ctx, 10, 202, 340, 236, { highlight: true, alpha: 0.97 });
        drawPixelText(ctx, `【迷宮即時換裝：${m.name} 可裝備清單】`, 22, 216, { size: 13, color: '#ffe675' });
        if (fitItems.length === 0) {
          drawPixelText(ctx, '軍備庫內目前沒有此角色可穿戴的新裝備', SCREEN_W / 2, 304, {
            size: 12,
            color: '#9aa6c7',
            align: 'center',
            bold: false,
          });
        } else {
          fitItems.slice(0, 6).forEach((entry, idx) => {
            const y = 248 + idx * 30;
            const sel = idx === this.listCursor;
            if (sel) {
              ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
              ctx.fillRect(18, y - 4, 324, 24);
              drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
            }
            drawPixelText(ctx, entry.item.name, 42, y, { size: 13, color: sel ? '#fff2a6' : '#e6ecff', bold: sel });
          });
        }
      }
    }
  }

  _renderEventOverlays(ctx, state) {
    if (this.mode === 'modal_info' && this.modalData) {
      ctx.fillStyle = 'rgba(4, 5, 14, 0.55)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 20, 170, 320, 174, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, this.modalData.title, SCREEN_W / 2, 188, {
        size: 15,
        color: this.modalData.accent || '#ffe675',
        align: 'center',
      });
      this.modalData.lines.forEach((ln, i) => {
        drawPixelText(ctx, ln, SCREEN_W / 2, 222 + i * 26, {
          size: 13,
          color: '#f2f6ff',
          align: 'center',
          bold: false,
        });
      });
      drawPixelText(ctx, '按 A／B 繼續探索', SCREEN_W / 2, 314, {
        size: 12,
        color: '#9ee8ff',
        align: 'center',
        bold: false,
      });
      return;
    }

    if (this.mode === 'merchant') {
      ctx.fillStyle = 'rgba(4, 5, 14, 0.72)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 12, 56, 336, 40, { fillTop: '#163829', fillBot: '#091c13', highlight: true });
      drawPixelText(ctx, `迷宮商人（第${this.stage.id}關限定補給）`, 22, 69, { size: 13, color: '#8effb2' });
      drawPixelText(ctx, `${state.gold}G`, 338, 69, { size: 13, color: '#ffe675', align: 'right' });

      drawSfcWindow(ctx, 12, 104, 336, 266, { alpha: 0.96 });
      const win = 8;
      const start = Math.max(0, Math.min(this.merchantCursor - 3, Math.max(0, this.merchantStock.length - win)));
      for (let i = 0; i < win; i++) {
        const idx = start + i;
        if (idx >= this.merchantStock.length) break;
        const entry = this.merchantStock[idx];
        const y = 118 + i * 30;
        const sel = idx === this.merchantCursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(20, y - 4, 320, 24);
          drawPixelText(ctx, '▶', 24, y, { size: 13, color: '#ffe159' });
        }
        const tag = entry.kind === 'gear' ? '★稀有 ' : '';
        drawPixelText(ctx, `${tag}${entry.item.name}`, 42, y, {
          size: 13,
          color: sel ? '#fff2a6' : entry.kind === 'gear' ? '#ffd480' : '#e6ecff',
          bold: sel,
        });
        drawPixelText(ctx, `${entry.item.price}G`, 336, y, {
          size: 12,
          color: state.gold >= entry.item.price ? '#ffe375' : '#ff7b89',
          align: 'right',
          bold: false,
        });
      }

      const focused = this.merchantStock[this.merchantCursor];
      drawSfcWindow(ctx, 12, 378, 336, 94, { fillTop: '#141a2e', fillBot: '#080b16', alpha: 0.96 });
      if (focused) {
        drawPixelText(ctx, focused.item.name, 24, 392, { size: 14, color: '#ffe675' });
        drawPixelText(ctx, (focused.item.desc || `高階裝備（已納入軍備庫可即時換裝）`).slice(0, 25), 24, 420, {
          size: 12,
          color: '#cde8ff',
          bold: false,
        });
      }
      drawPixelText(ctx, 'A 購買  ｜  B 告別迷宮商人', SCREEN_W / 2, 446, {
        size: 12,
        color: '#8effb2',
        align: 'center',
        bold: false,
      });
      return;
    }

    if (this.mode === 'encounter_preview') {
      // 依企劃書 7.3 節：保留當下迷宮畫面作背景！呈現隨機混搭 3 人人類敵隊與獨立戰鬥入口
      drawSfcWindow(ctx, 14, 108, 332, 206, { fillTop: '#291020', fillBot: '#120710', highlight: true, alpha: 0.94 });
      drawPixelText(ctx, '⚔ 遭遇人類勇者 3 人小隊！', SCREEN_W / 2, 124, { size: 15, color: '#ff96a8', align: 'center' });
      this.encounterEnemies.forEach((e, idx) => {
        drawPixelText(ctx, `${idx + 1}. ${e.name}（${e.role}・${e.skills.length}技）`, 32, 156 + idx * 24, {
          size: 13,
          color: '#f2f6ff',
          bold: false,
        });
      });
      drawPixelText(ctx, '（完整 DQ 3v3 回合戰鬥系統將於第四階段接入）', SCREEN_W / 2, 232, {
        size: 11,
        color: '#b8c4e6',
        align: 'center',
        bold: false,
      });

      const opts = ['快速模擬捷勝 (獲EXP/JP/G)', '安全脫離'];
      opts.forEach((lbl, idx) => {
        const sel = this.encounterCursor === idx;
        if (idx === 0) {
          drawYellowTemptButton(ctx, 28, 260, 206, 36, lbl, sel);
        } else {
          drawSfcWindow(ctx, 242, 260, 90, 36, { highlight: sel });
          drawPixelText(ctx, lbl, 287, 271, { size: 12, color: sel ? '#ffe878' : '#b8c4e6', align: 'center' });
        }
      });
      return;
    }

    if (this.mode === 'stairs_save') {
      ctx.fillStyle = 'rgba(4, 5, 14, 0.64)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 24, 174, 312, 166, { highlight: true, alpha: 0.96 });
      const isBottom = this.floorNum >= this.stage.floors;
      drawPixelText(ctx, isBottom ? '發現 Boss 殿堂大門！' : `發現通往 B${this.floorNum + 1}F 的樓梯！`, SCREEN_W / 2, 192, {
        size: 15,
        color: '#ffe675',
        align: 'center',
      });
      drawPixelText(ctx, '是否於此樓梯紀錄冒險？（與教會共用存檔）', SCREEN_W / 2, 226, {
        size: 12,
        color: '#f0f5ff',
        align: 'center',
        bold: false,
      });

      ['是（紀錄冒險）', '否（略過）'].forEach((lbl, idx) => {
        const bx = idx === 0 ? 38 : 190;
        const sel = this.stairsSaveCursor === idx;
        drawSfcWindow(ctx, bx, 274, 132, 42, {
          fillTop: sel ? '#3d2c0a' : '#141c38',
          fillBot: sel ? '#241804' : '#0a0f22',
          highlight: sel,
        });
        drawPixelText(ctx, lbl, bx + 66, 287, { size: 13, color: sel ? '#ffe878' : '#b7c2e2', align: 'center' });
      });
      return;
    }

    if (this.mode === 'stairs_choice') {
      ctx.fillStyle = 'rgba(4, 5, 14, 0.68)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 20, 152, 320, 214, { highlight: true, alpha: 0.96 });
      const isBottom = this.floorNum >= this.stage.floors;
      drawPixelText(
        ctx,
        isBottom ? `第${this.stage.id}關最底層・最終抉擇` : `B${this.floorNum}F 樓梯・請選擇下一步`,
        SCREEN_W / 2,
        170,
        { size: 15, color: '#ffe675', align: 'center' }
      );
      drawPixelText(
        ctx,
        isBottom ? '前方傳來強大的人類 Boss 氣息！' : '繼續深入探索，還是保守撤退回城整補？',
        SCREEN_W / 2,
        200,
        { size: 12, color: '#cde4ff', align: 'center', bold: false }
      );

      // 依企劃書 5.2 / 5.3 節：主誘惑按鈕「大尺寸＋鮮豔黃底」，撤退按鈕「較小尺寸」
      drawYellowTemptButton(
        ctx,
        42,
        234,
        276,
        54,
        isBottom ? '⚔ 決戰 Boss！' : `▼ 下一層（前往 B${this.floorNum + 1}F）`,
        this.stairsChoiceCursor === 0
      );

      const retSel = this.stairsChoiceCursor === 1;
      drawSfcWindow(ctx, 98, 306, 164, 38, {
        fillTop: retSel ? '#243054' : '#12172b',
        fillBot: '#090c18',
        highlight: retSel,
      });
      drawPixelText(ctx, '回到城鎮整補', 180, 318, {
        size: 13,
        color: retSel ? '#fff0a8' : '#a9b6d9',
        align: 'center',
      });
      return;
    }

    if (this.mode === 'boss_blessing') {
      ctx.fillStyle = 'rgba(18, 12, 34, 0.82)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 20, 184, 320, 156, { fillTop: '#36260b', fillBot: '#1c1204', highlight: true, alpha: 0.97 });
      drawPixelText(ctx, '✦ 神秘力量賜福 ✦', SCREEN_W / 2, 204, { size: 16, color: '#fff08a', align: 'center' });
      drawPixelText(ctx, '「神秘的力量賜福你，', SCREEN_W / 2, 240, { size: 14, color: '#ffffff', align: 'center' });
      drawPixelText(ctx, '讓你恢復到精力充沛！」', SCREEN_W / 2, 266, { size: 14, color: '#ffffff', align: 'center' });
      drawPixelText(ctx, '（全員 HP／MP 100% 回復・異常全解｜按 A 進入 Boss 房）', SCREEN_W / 2, 306, {
        size: 11,
        color: '#ffe680',
        align: 'center',
        bold: false,
      });
      return;
    }

    if (this.mode === 'boss_preview') {
      const boss = this._getStageBoss(state);
      ctx.fillStyle = 'rgba(8, 5, 16, 0.88)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 16, 114, 328, 250, { fillTop: '#330e1c', fillBot: '#14050b', highlight: true, alpha: 0.96 });
      drawPixelText(ctx, `【第${this.stage.id}關 固定 Boss 聖殿】`, SCREEN_W / 2, 134, {
        size: 15,
        color: '#ffe675',
        align: 'center',
      });
      drawPixelText(ctx, boss.name, SCREEN_W / 2, 168, { size: 17, color: '#ff8a9e', align: 'center' });
      drawPixelText(ctx, `${boss.title}｜HP ${boss.hp}`, SCREEN_W / 2, 198, {
        size: 13,
        color: '#cde8ff',
        align: 'center',
        bold: false,
      });
      drawPixelText(ctx, '完整固定 Boss 戰與大立繪將於第四階段開啟', SCREEN_W / 2, 232, {
        size: 12,
        color: '#c4b8d9',
        align: 'center',
        bold: false,
      });

      drawYellowTemptButton(
        ctx,
        44,
        266,
        272,
        42,
        this.stage.id < 6 ? `模擬擊破 Boss（解鎖第${this.stage.id + 1}關）` : '模擬擊破最終 Boss',
        this.bossPreviewCursor === 0
      );

      const bkSel = this.bossPreviewCursor === 1;
      drawSfcWindow(ctx, 104, 318, 152, 32, { highlight: bkSel });
      drawPixelText(ctx, '返回樓梯口', 180, 327, { size: 12, color: bkSel ? '#ffe878' : '#b7c2e2', align: 'center' });
    }
  }

  render(ctx, t) {
    const state = this.app.gameState;
    if (!state || !this.floor) return;

    ctx.fillStyle = '#070812';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 頂部迷宮探索資訊條
    drawSfcWindow(ctx, 10, 6, 340, 30, { fillTop: '#162145', fillBot: '#090e21', highlight: true });
    drawPixelText(ctx, `第${this.stage.id}關 ${this.stage.name} B${this.floorNum}F`, 20, 14, {
      size: 13,
      color: '#ffe675',
    });
    drawPixelText(ctx, `朝${DIRS[this.player.dir].name}｜${state.gold}G`, 340, 14, {
      size: 13,
      color: '#9ee8ff',
      align: 'right',
      bold: false,
    });

    // 主第一人稱 SFC 16-bit 迷宮視窗
    drawSfcWindow(ctx, VIEW_RECT.x - 2, VIEW_RECT.y - 2, VIEW_RECT.w + 4, VIEW_RECT.h + 4, { alpha: 1 });
    renderFirstPersonDungeon(ctx, VIEW_RECT, this.stage, this.floor, this.player, this.anim, t);

    // 僅在純探索狀態顯示右上角局部小地圖（遇敵切場時隱藏探索 UI）
    if (this.mode === 'explore') {
      this._renderMiniMap(ctx);
    }

    // 3 人魔族隊伍狀態卡（附 SFC 立繪與 HP/MP 條）
    this._renderPartyBar(ctx, state);

    // 下方探索實況日誌窗
    drawSfcWindow(ctx, 10, 418, 340, 96, { fillTop: '#111630', fillBot: '#070a18' });
    this.logs.slice(0, 3).forEach((ln, idx) => {
      drawPixelText(ctx, ln.slice(0, 30), 20, 430 + idx * 26, {
        size: 12,
        color: idx === 0 ? '#fff2a6' : '#b7c4e6',
        bold: idx === 0,
      });
    });

    // 底部提示條
    drawSfcWindow(ctx, 10, 520, 340, 32, { fillTop: '#161029', fillBot: '#090614' });
    drawPixelText(ctx, '▲前進 ▼後退 ◀▶轉向｜B探索選單｜點地圖看全圖', SCREEN_W / 2, 529, {
      size: 11,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });

    // 覆蓋視窗分流
    if (this.mode === 'fullmap') {
      this._renderFullMapModal(ctx);
    } else if (this.mode.startsWith('camp_')) {
      this._renderCampOverlays(ctx, state);
    } else if (this.mode !== 'explore' && this.mode !== 'swirl_encounter') {
      this._renderEventOverlays(ctx, state);
    }
  }
}
