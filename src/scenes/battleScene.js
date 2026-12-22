// 第四階段核心（4.1＋4.3）：正統 DQ 風格 3v3 獨立戰鬥 UI 與 6 大關固定 Boss 房
// 獨立於探索 UI（完全隱藏小地圖與迷宮導覽）：上方 3 格我方純狀態方格（不畫背部模型）、
// 中央保留當下迷宮背景（一般戰）或固定 Boss 房背景（Boss 戰）、下方經典 DQ 5 指令與飛出特效／傷害跳字演出

import { SCREEN_W, SCREEN_H, drawSfcWindow, drawPixelText, drawYellowTemptButton } from '../core/sfcDraw.js';
import { renderFirstPersonDungeon } from '../core/dungeonRenderer.js';
import { drawEnemySprite, drawBossSprite, drawBossRoomBackdrop, drawBattleVfx } from '../core/battleSprites.js';
import {
  getMemberBattleSkills,
  getCombatStats,
  buildBossCombatant,
  buildRandomEnemyTeam,
  getElementMultiplier,
  chooseEnemyAction,
  tryApplyAilment,
  settleBattleVictory,
  applyDqWipeoutPenalty,
} from '../core/battleEngine.js';
import { writeSave } from '../core/save.js';
import {
  STATUS_AILMENTS,
  calcPhysicalDamage,
  calcMagicDamage,
  calcHealAmount,
  calcCritChance,
  calcHitChance,
} from '../data/balance.js';
import { ITEM_BY_ID } from '../data/equipment.js';

const STAGE_RECT = { x: 10, y: 98, w: 340, h: 244 };

const MAIN_COMMANDS = [
  { id: 'attack', label: '攻擊' },
  { id: 'skill', label: '技能' },
  { id: 'defend', label: '防禦' },
  { id: 'item', label: '道具' },
  { id: 'flee', label: '逃跑' },
];

export class BattleScene {
  constructor(app) {
    this.app = app;
    this.stage = null;
    this.isBoss = false;
    this.dungeonBg = null; // 一般戰保留原本第一人稱迷宮快照參數

    this.players = [];
    this.enemies = [];
    this.turnNumber = 1;

    // 'cmd_main' | 'cmd_skill' | 'cmd_item' | 'cmd_target_enemy' | 'cmd_target_ally' | 'executing'
    // | 'ngplus_quote' | 'victory' | 'wipeout' | 'escaped'
    this.phase = 'cmd_main';
    this.activePlayerIdx = 0;
    this.plannedActions = [];
    this.cmdCursor = 0;
    this.subCursor = 0;
    this.targetCursor = 0;
    this.pendingAction = null;

    // 演出佇列與視覺特效
    this.actionQueue = [];
    this.stepTimer = 0;
    this.currentAnim = null;
    this.vfx = null;
    this.floatTexts = [];
    this.logs = [];
    this.victorySummary = null;
    this.wipeoutSummary = null;
    this.ngPlusQuoteText = '';
    this.bossClearedName = '';
  }

  startBattle({ stage, isBoss = false, dungeonBg = null }) {
    const state = this.app.gameState;
    this.stage = stage;
    this.isBoss = Boolean(isBoss);
    this.dungeonBg = dungeonBg;
    this.turnNumber = 1;

    this.players = state.party.map((member, idx) => ({
      idx,
      uid: member.uid,
      name: member.name,
      side: 'player',
      member,
      get hp() {
        return this.member.hp;
      },
      set hp(v) {
        this.member.hp = v;
      },
      get mp() {
        return this.member.mp;
      },
      set mp(v) {
        this.member.mp = v;
      },
      tempAilments: {},
      buffs: {},
      defending: false,
      shakeTimer: 0,
      hitFlash: 0,
    }));

    if (this.isBoss) {
      const boss = buildBossCombatant(stage, state.party[0]?.jobId);
      boss.shakeTimer = 0;
      boss.hitFlash = 0;
      this.enemies = [boss];
      this.logs = [
        `【第${stage.id}關 固定 Boss 決戰】`,
        `${boss.name}（${boss.title}）擋住了去路！`,
      ];
    } else {
      this.enemies = buildRandomEnemyTeam(stage).map((e) => ({ ...e, shakeTimer: 0, hitFlash: 0 }));
      this.logs = [`人類勇者小隊現身！${this.enemies.map((e) => e.name).join('・')}`];
    }

    this.floatTexts = [];
    this.vfx = null;
    this.victorySummary = null;
    this.wipeoutSummary = null;
    this._beginCommandPhase();
  }

  _pushLog(msg) {
    this.logs.unshift(msg);
    if (this.logs.length > 4) this.logs.length = 4;
  }

  _getEnemyCenter(idx) {
    if (this.isBoss || this.enemies.length === 1) {
      return { x: STAGE_RECT.x + STAGE_RECT.w / 2, y: STAGE_RECT.y + 148 };
    }
    const xs = [STAGE_RECT.x + 62, STAGE_RECT.x + 170, STAGE_RECT.x + 278];
    return { x: xs[idx] || STAGE_RECT.x + 170, y: STAGE_RECT.y + 128 };
  }

  _getPlayerCenter(idx) {
    const xs = [65, 180, 295];
    return { x: xs[idx] || 180, y: 60 };
  }

  _spawnFloatText(x, y, text, color = '#ffffff', big = false) {
    this.floatTexts.push({ x, y, text, color, big, age: 0, life: 0.95 });
  }

  _beginCommandPhase() {
    this.plannedActions = new Array(this.players.length).fill(null);
    for (const p of this.players) p.defending = false;
    for (const e of this.enemies) e.defending = false;

    const firstIdx = this._findNextCommandablePlayer(0);
    if (firstIdx === -1) {
      this._startTurnExecution();
      return;
    }
    this.activePlayerIdx = firstIdx;
    this.cmdCursor = 0;
    this.subCursor = 0;
    this.phase = 'cmd_main';
  }

  _findNextCommandablePlayer(fromIdx) {
    for (let i = fromIdx; i < this.players.length; i++) {
      const p = this.players[i];
      if (p.hp <= 0) continue;
      if (p.tempAilments.sleep || p.tempAilments.stun || p.tempAilments.confuse) continue;
      return i;
    }
    return -1;
  }

  _findPrevCommandablePlayer(beforeIdx) {
    for (let i = beforeIdx - 1; i >= 0; i--) {
      const p = this.players[i];
      if (p.hp <= 0) continue;
      if (p.tempAilments.sleep || p.tempAilments.stun || p.tempAilments.confuse) continue;
      return i;
    }
    return -1;
  }

  _commitPlayerAction(action) {
    this.plannedActions[this.activePlayerIdx] = action;
    const nextIdx = this._findNextCommandablePlayer(this.activePlayerIdx + 1);
    if (nextIdx === -1) {
      this._startTurnExecution();
    } else {
      this.activePlayerIdx = nextIdx;
      this.cmdCursor = 0;
      this.subCursor = 0;
      this.phase = 'cmd_main';
    }
  }

  _getBattleItems(state) {
    const out = [];
    for (const [id, qty] of Object.entries(state.inventory || {})) {
      if (qty <= 0) continue;
      const item = ITEM_BY_ID[id];
      if (!item || item.escapeDungeon) continue; // 歸城煙霧僅迷宮使用
      out.push({ id, qty, item });
    }
    return out;
  }

  _startTurnExecution() {
    this.phase = 'executing';
    const order = [];

    // 收集我方行動（含混亂／睡眠／暈眩自動排程，以便回合中顯示提示）
    this.players.forEach((p, idx) => {
      if (p.hp <= 0) return;
      const st = getCombatStats(p);
      const act = this.plannedActions[idx] || { type: 'attack', targetIdx: 0 };
      if (act.type === 'defend') p.defending = true;
      order.push({
        actor: p,
        action: act,
        speed: st.agi * (0.85 + Math.random() * 0.3) + (act.type === 'defend' ? 500 : 0),
      });
    });

    // 收集敵方行動（二階段最終 Boss 可獲得額外第 2 動！）
    this.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const st = getCombatStats(e);
      const count = e.isFinalBoss && e.phase2 ? 2 : 1;
      for (let c = 0; c < count; c++) {
        order.push({
          actor: e,
          action: null, // 輪到行動時再由 AI 即時決策，避免打空氣
          speed: st.agi * (0.85 + Math.random() * 0.3) - c * 18,
        });
      }
    });

    order.sort((a, b) => b.speed - a.speed);
    this.actionQueue = order;
    this.actionQueue.push({ isEndOfTurn: true });
    this.stepTimer = 0.15;
  }

  _pickAliveEnemy(preferredIdx) {
    if (this.enemies[preferredIdx] && this.enemies[preferredIdx].hp > 0) return this.enemies[preferredIdx];
    return this.enemies.find((e) => e.hp > 0) || null;
  }

  _pickAlivePlayer(preferredIdx) {
    if (this.players[preferredIdx] && this.players[preferredIdx].hp > 0) return this.players[preferredIdx];
    return this.players.find((p) => p.hp > 0) || null;
  }

  _vfxKindForSkill(skill) {
    if (!skill) return 'phys';
    if (skill.type === 'heal' || skill.type === 'revive' || skill.type === 'cleanse') return 'heal';
    if (skill.type === 'buff') return 'buff';
    if (skill.element && skill.element !== 'none' && skill.element !== 'stage') return skill.element;
    if (skill.type === 'magic' || skill.type === 'percent' || skill.type === 'dispel') return 'dark';
    return 'phys';
  }

  _triggerActorShake(actor) {
    actor.shakeTimer = 0.24;
  }

  _executeQueuedItem(entry) {
    const state = this.app.gameState;
    if (entry.isEndOfTurn) {
      this._processEndOfTurn();
      return;
    }

    const actor = entry.actor;
    if (actor.hp <= 0) {
      this.stepTimer = 0.05;
      return;
    }

    // 1. 檢查睡眠／暈眩／麻痺／混亂
    if (actor.tempAilments.sleep) {
      actor.tempAilments.sleep -= 1;
      if (actor.tempAilments.sleep <= 0) delete actor.tempAilments.sleep;
      this._pushLog(`${actor.name} 正在沉睡中，無法行動！`);
      this.stepTimer = 0.55;
      return;
    }
    if (actor.tempAilments.stun) {
      delete actor.tempAilments.stun;
      this._pushLog(`${actor.name} 陷入暈眩，跳過本回合！`);
      this.stepTimer = 0.55;
      return;
    }
    const persistAils = actor.side === 'player' ? actor.member.ailments : actor.ailments;
    if ((persistAils || []).includes('paralyze') && Math.random() < 0.45) {
      this._pushLog(`${actor.name} 全身麻痺，動彈不得！`);
      this.stepTimer = 0.55;
      return;
    }

    let action = entry.action;
    if (actor.tempAilments.confuse) {
      actor.tempAilments.confuse -= 1;
      if (actor.tempAilments.confuse <= 0) delete actor.tempAilments.confuse;
      if (Math.random() < 0.35) {
        this._pushLog(`${actor.name} 陷入混亂，呆在原地發愣！`);
        this.stepTimer = 0.55;
        return;
      }
      // 混亂隨機普攻
      action = { type: 'attack', targetIdx: Math.floor(Math.random() * 3) };
    } else if (actor.side === 'enemy') {
      action = chooseEnemyAction(actor, this.enemies, this.players);
    }

    // 2. 逃跑判定
    if (action.type === 'flee') {
      if (this.isBoss) {
        this._pushLog('固定 Boss 戰無法逃跑！');
        this.stepTimer = 0.55;
        return;
      }
      const pAgi = this.players.filter((p) => p.hp > 0).reduce((s, p) => s + getCombatStats(p).agi, 0);
      const eAgi = this.enemies.filter((e) => e.hp > 0).reduce((s, e) => s + getCombatStats(e).agi, 0);
      const fleeChance = Math.max(0.35, Math.min(0.88, 0.55 + (pAgi - eAgi) * 0.006));
      if (Math.random() < fleeChance) {
        this._pushLog('魔族小隊俐落撤退，成功脫離戰鬥！');
        this.app.audio?.playSfx('flee');
        this.actionQueue = [];
        this.phase = 'escaped';
        return;
      }
      this._pushLog('逃跑失敗！被人類小隊包抄住了！');
      this.stepTimer = 0.65;
      return;
    }

    // 3. 防禦指令
    if (action.type === 'defend') {
      actor.defending = true;
      this._triggerActorShake(actor);
      this._pushLog(`${actor.name} 架起防禦姿態（本回合傷害減半）！`);
      this.stepTimer = 0.48;
      return;
    }

    // 4. Boss 蓄力通知
    if (action.type === 'charge') {
      this._triggerActorShake(actor);
      this._pushLog(`${actor.name} 高舉聖劍聚集光芒，準備施放「${action.skill.name}」！`);
      this.stepTimer = 0.72;
      return;
    }

    // 5. 道具使用（FF 攻擊道具／回復／復活／解狀態，不受封魔沉默影響！）
    if (action.type === 'item') {
      this._runItemAction(state, actor, action);
      this.stepTimer = 0.78;
      return;
    }

    // 6. 技能施放
    if (action.type === 'skill') {
      this._runSkillAction(state, actor, action);
      this.stepTimer = 0.8;
      return;
    }

    // 7. 普通物理攻擊
    this._runPhysicalAttack(actor, action);
    this.stepTimer = 0.72;
  }

  _launchVfx(actor, target, kind) {
    const src = actor.side === 'player' ? this._getPlayerCenter(actor.idx) : this._getEnemyCenter(this.enemies.indexOf(actor));
    const dst = target
      ? target.side === 'player'
        ? this._getPlayerCenter(target.idx)
        : this._getEnemyCenter(this.enemies.indexOf(target))
      : { x: STAGE_RECT.x + STAGE_RECT.w / 2, y: STAGE_RECT.y + 140 };
    this.vfx = { sx: src.x, sy: src.y, tx: dst.x, ty: dst.y, kind, progress: 0 };
    const sfxMap = {
      fire: 'magic_fire',
      ice: 'magic_ice',
      thunder: 'magic_thunder',
      dark: 'magic_dark',
      light: 'magic_light',
      heal: 'heal',
      buff: 'blessing',
      phys: 'slash',
    };
    this.app.audio?.playSfx(sfxMap[kind] || 'slash');
  }

  _dealDamageToTarget(attacker, target, dmg, options = {}) {
    const { isCrit = false, elemMult = 1.0, wakeSleep = false } = options;
    if (!target || target.hp <= 0) return 0;

    let finalDmg = Math.max(1, Math.round(dmg));
    if (target.buffs.evadeOnce && wakeSleep) {
      target.buffs.evadeOnce = false;
      const pos = target.side === 'player' ? this._getPlayerCenter(target.idx) : this._getEnemyCenter(this.enemies.indexOf(target));
      this._spawnFloatText(pos.x, pos.y - 16, '分身閃避!', '#8ae3ff', false);
      return 0;
    }

    target.hp = Math.max(0, target.hp - finalDmg);
    target.hitFlash = 0.25;
    target.shakeTimer = 0.22;
    if (wakeSleep && target.tempAilments.sleep) {
      delete target.tempAilments.sleep;
    }

    const pos = target.side === 'player' ? this._getPlayerCenter(target.idx) : this._getEnemyCenter(this.enemies.indexOf(target));
    const tag = isCrit ? `CRIT ${finalDmg}!` : elemMult > 1.05 ? `WEAK ${finalDmg}` : `${finalDmg}`;
    const col = isCrit ? '#ffe84d' : elemMult > 1.05 ? '#ff944d' : target.side === 'player' ? '#ff6b7a' : '#ffffff';
    if (isCrit) this.app.audio?.playSfx('crit');
    this._spawnFloatText(pos.x, pos.y - 12, tag, col, isCrit);
    return finalDmg;
  }

  _runPhysicalAttack(actor, action) {
    this._triggerActorShake(actor);
    const target =
      actor.side === 'player'
        ? this._pickAliveEnemy(action.targetIdx || 0)
        : action.target && action.target.hp > 0
        ? action.target
        : this._pickAlivePlayer(0);
    if (!target) return;

    this._launchVfx(actor, target, 'phys');
    const atkSt = getCombatStats(actor);
    const defSt = getCombatStats(target);
    const isBlind = (actor.side === 'player' ? actor.member.ailments : actor.ailments || []).includes('blind');
    if (Math.random() > calcHitChance(atkSt.agi, defSt.agi, isBlind)) {
      const pos = target.side === 'player' ? this._getPlayerCenter(target.idx) : this._getEnemyCenter(this.enemies.indexOf(target));
      this._spawnFloatText(pos.x, pos.y - 12, 'MISS', '#b5c2e0', false);
      this._pushLog(`${actor.name} 的攻擊被 ${target.name} 閃開了！`);
      return;
    }

    const isCrit = Math.random() < calcCritChance(atkSt.luk, atkSt.critBonus);
    let mult = actor.buffs.charge2x ? 2.0 : 1.0;
    actor.buffs.charge2x = false;
    let dmg = calcPhysicalDamage({
      atk: atkSt.atk,
      def: defSt.def,
      skillMult: mult,
      isCrit,
      isDefending: target.defending,
    });
    if (defSt.physDmgReduce) dmg = Math.max(1, Math.round(dmg * (1 - defSt.physDmgReduce)));
    const dealt = this._dealDamageToTarget(actor, target, dmg, { isCrit, wakeSleep: true });
    this._pushLog(`${actor.name} 攻擊 ${target.name}，造成 ${dealt} 點傷害${isCrit ? '（會心一擊！）' : ''}`);
  }

  _runItemAction(state, actor, action) {
    const item = ITEM_BY_ID[action.itemId];
    if (!item || (state.inventory[action.itemId] || 0) <= 0) {
      this._pushLog(`${actor.name} 翻找背包但道具已用盡！`);
      return;
    }
    state.inventory[action.itemId] -= 1;
    if (state.inventory[action.itemId] <= 0) delete state.inventory[action.itemId];
    this._triggerActorShake(actor);

    if (item.category === 'attack') {
      const targets = item.target === 'all' ? this.enemies.filter((e) => e.hp > 0) : [this._pickAliveEnemy(action.targetIdx || 0)].filter(Boolean);
      this._launchVfx(actor, targets[0], item.element || 'fire');
      let sum = 0;
      for (const tgt of targets) {
        if (item.fixedDamage) {
          sum += this._dealDamageToTarget(actor, tgt, item.fixedDamage, {});
        } else {
          const elemMult = getElementMultiplier(item.element, tgt);
          const dmg = calcMagicDamage({
            skillPower: item.power || 60,
            matk: 16,
            mdef: getCombatStats(tgt).mdef * 0.5,
            elemMult,
            isDefending: tgt.defending,
          });
          sum += this._dealDamageToTarget(actor, tgt, dmg, { elemMult });
        }
      }
      this._pushLog(`${actor.name} 投擲「${item.name}」！共造成 ${sum} 點傷害！`);
      return;
    }

    const tgt = this.players[action.targetIdx || 0] || actor;
    const tst = getCombatStats(tgt);
    this._launchVfx(actor, tgt, 'heal');
    const pos = this._getPlayerCenter(tgt.idx);

    if (item.reviveRatio) {
      if (tgt.hp <= 0) {
        tgt.hp = Math.max(1, Math.round(tst.maxHp * item.reviveRatio));
        tgt.member.ailments = [];
        this._spawnFloatText(pos.x, pos.y - 12, `復活 +${tgt.hp}`, '#8effb2', true);
        this._pushLog(`${actor.name} 使用「${item.name}」復活了 ${tgt.name}！`);
      } else {
        this._pushLog(`${tgt.name} 並未陣亡！`);
      }
    } else if (item.fullRestore) {
      tgt.hp = tst.maxHp;
      tgt.mp = tst.maxMp;
      this._spawnFloatText(pos.x, pos.y - 12, 'FULL!', '#ffe875', true);
      this._pushLog(`${actor.name} 使用「${item.name}」，${tgt.name} 完全恢復！`);
    } else if (item.hp) {
      const gain = Math.min(tst.maxHp - tgt.hp, item.hp);
      tgt.hp = Math.min(tst.maxHp, tgt.hp + item.hp);
      this._spawnFloatText(pos.x, pos.y - 12, `+${gain} HP`, '#63ff9c', false);
      this._pushLog(`${actor.name} 對 ${tgt.name} 使用「${item.name}」回復 ${gain} HP！`);
    } else if (item.mp) {
      const gain = Math.min(tst.maxMp - tgt.mp, item.mp);
      tgt.mp = Math.min(tst.maxMp, tgt.mp + item.mp);
      this._spawnFloatText(pos.x, pos.y - 12, `+${gain} MP`, '#8ae3ff', false);
      this._pushLog(`${actor.name} 對 ${tgt.name} 使用「${item.name}」回復 ${gain} MP！`);
    } else if (item.cleanseAll) {
      tgt.member.ailments = [];
      tgt.tempAilments = {};
      this._spawnFloatText(pos.x, pos.y - 12, '淨化!', '#8effb2', false);
      this._pushLog(`${actor.name} 用「${item.name}」淨化了 ${tgt.name} 的異常！`);
    }
  }

  _runSkillAction(state, actor, action) {
    const sk = action.skill;
    const atkSt = getCombatStats(actor);
    const persistAils = actor.side === 'player' ? actor.member.ailments : actor.ailments;

    // 檢查封魔沉默（魔法與治療法術受阻）
    if (
      actor.side === 'player' &&
      (persistAils || []).includes('silence') &&
      ['magic', 'heal', 'revive', 'cleanse', 'dispel', 'percent', 'drainMagic'].includes(sk.type)
    ) {
      this._pushLog(`${actor.name} 遭到「封魔沉默」，無法施放「${sk.name}」！`);
      return;
    }

    if (actor.side === 'player') {
      const mpCost = Math.max(0, Math.round((sk.mp || 0) * (1 - atkSt.mpCostReduce)));
      if (actor.mp < mpCost) {
        this._pushLog(`${actor.name} MP 不足，改為普通攻擊！`);
        this._runPhysicalAttack(actor, { targetIdx: action.targetIdx || 0 });
        return;
      }
      actor.mp -= mpCost;
    }

    this._triggerActorShake(actor);

    // 二階段覺醒（最終 Boss 專用）
    if (sk.type === 'phase2') {
      actor.phase2 = true;
      actor.buffs.atkMod = 1.2;
      actor.buffs.matkMod = 1.2;
      this._launchVfx(actor, actor, 'light');
      this.app.audio?.playBgm('final_boss', 1.12);
      this._pushLog(`★ ${actor.name} 解放【${sk.name}】！力量暴漲並獲得每回合二動！`);
      return;
    }

    const foeList = actor.side === 'player' ? this.enemies : this.players;
    const friendList = actor.side === 'player' ? this.players : this.enemies;

    // 治療／復活／淨化
    if (sk.type === 'heal' || sk.type === 'revive' || sk.type === 'cleanse') {
      const targets =
        sk.target === 'self'
          ? [actor]
          : sk.target === 'allyAll'
          ? friendList.filter((f) => f.hp > 0)
          : action.targetAlly
          ? [action.targetAlly]
          : [friendList[action.targetIdx || 0] || actor];
      this._launchVfx(actor, targets[0], 'heal');
      for (const tgt of targets) {
        const tst = getCombatStats(tgt);
        const pos = tgt.side === 'player' ? this._getPlayerCenter(tgt.idx) : this._getEnemyCenter(this.enemies.indexOf(tgt));
        if (sk.type === 'revive') {
          if (tgt.hp <= 0) {
            tgt.hp = Math.max(1, Math.round(tst.maxHp * (sk.ratio || 0.6)));
            if (tgt.side === 'player') tgt.member.ailments = [];
            this._spawnFloatText(pos.x, pos.y - 12, `復活 +${tgt.hp}`, '#63ff9c', true);
          }
        } else if (sk.type === 'heal') {
          const amt = calcHealAmount({ skillPower: sk.power || 40, mnd: atkSt.mnd, relicHealBonus: Math.max(0, atkSt.healPower - atkSt.mnd) });
          tgt.hp = Math.min(tst.maxHp, tgt.hp + amt);
          if (sk.cleanse && tgt.side === 'player') tgt.member.ailments = [];
          this._spawnFloatText(pos.x, pos.y - 12, `+${amt}`, '#63ff9c', false);
        } else if (sk.type === 'cleanse') {
          if (tgt.side === 'player') tgt.member.ailments = [];
          else tgt.ailments = [];
          tgt.tempAilments = {};
          this._spawnFloatText(pos.x, pos.y - 12, '淨化', '#8effb2', false);
        }
      }
      this._pushLog(`${actor.name} 施放了「${sk.name}」！`);
      return;
    }

    // 增益 Buff
    if (sk.type === 'buff') {
      const targets = sk.target === 'allyAll' ? friendList.filter((f) => f.hp > 0) : [actor];
      this._launchVfx(actor, targets[0], 'buff');
      for (const tgt of targets) {
        if (sk.buff === 'atkUp' || sk.buff === 'atkDefUp' || sk.buff === 'allUp' || sk.buff === 'atkMatkUp' || sk.buff === 'atkMatkAgiUp') {
          tgt.buffs.atkMod = Math.min(1.6, (tgt.buffs.atkMod || 1) + 0.25);
        }
        if (sk.buff === 'defUp' || sk.buff === 'atkDefUp' || sk.buff === 'dualDefUp' || sk.buff === 'allUp' || sk.buff === 'ironGuard') {
          tgt.buffs.defMod = Math.min(1.6, (tgt.buffs.defMod || 1) + 0.25);
        }
        if (sk.buff === 'matkUp' || sk.buff === 'matkMdefUp' || sk.buff === 'matkAgiUp' || sk.buff === 'allUp' || sk.buff === 'atkMatkUp' || sk.buff === 'atkMatkAgiUp') {
          tgt.buffs.matkMod = Math.min(1.6, (tgt.buffs.matkMod || 1) + 0.25);
        }
        if (sk.buff === 'mdefUp' || sk.buff === 'dualDefUp' || sk.buff === 'matkMdefUp' || sk.buff === 'allUp') {
          tgt.buffs.mdefMod = Math.min(1.6, (tgt.buffs.mdefMod || 1) + 0.25);
        }
        if (sk.buff === 'agiUp' || sk.buff === 'agiEvadeUp' || sk.buff === 'matkAgiUp' || sk.buff === 'atkMatkAgiUp') {
          tgt.buffs.agiMod = Math.min(1.5, (tgt.buffs.agiMod || 1) + 0.25);
        }
        if (sk.buff === 'charge2x' || sk.buff === 'magic2x' || sk.buff === 'dualcast') tgt.buffs.charge2x = true;
        if (sk.buff === 'evadeOnce' || sk.buff === 'evadeUp' || sk.buff === 'counterEvade') tgt.buffs.evadeOnce = true;
        if (sk.buff === 'atkCritUp') {
          tgt.buffs.atkMod = Math.min(1.6, (tgt.buffs.atkMod || 1) + 0.2);
          tgt.buffs.critBonus = 0.2;
        }
      }
      this._pushLog(`${actor.name} 發動「${sk.name}」，戰力大幅強化！`);
      return;
    }

    // 攻擊／削弱／異常／驅散／偷竊
    const aliveFoes = foeList.filter((f) => f.hp > 0);
    if (aliveFoes.length === 0) return;

    const hits = sk.hits || 1;
    let targets = [];
    if (sk.target === 'all') {
      targets = aliveFoes;
    } else if (sk.target === 'random') {
      for (let h = 0; h < hits; h++) {
        targets.push(aliveFoes[Math.floor(Math.random() * aliveFoes.length)]);
      }
    } else {
      const single =
        actor.side === 'player'
          ? this._pickAliveEnemy(action.targetIdx || 0)
          : action.target && action.target.hp > 0
          ? action.target
          : aliveFoes[0];
      if (single) {
        for (let h = 0; h < hits; h++) targets.push(single);
      }
    }

    this._launchVfx(actor, targets[0], this._vfxKindForSkill(sk));
    const chargeMult = actor.buffs.charge2x ? 1.85 : 1.0;
    actor.buffs.charge2x = false;

    let totalDmg = 0;
    const extraNotes = [];

    for (const tgt of targets) {
      if (tgt.hp <= 0) continue;
      const defSt = getCombatStats(tgt);
      const elemMult = getElementMultiplier(sk.element, tgt);

      if (sk.type === 'dispel') {
        tgt.buffs = {};
        if (sk.power) {
          const d = calcMagicDamage({ skillPower: sk.power, matk: atkSt.matk, mdef: defSt.mdef, elemMult, isDefending: tgt.defending });
          totalDmg += this._dealDamageToTarget(actor, tgt, d, { elemMult });
        } else {
          extraNotes.push('解除增益');
        }
      } else if (sk.type === 'debuff') {
        if (sk.debuff === 'defDown' || sk.debuff === 'dualDefDown' || sk.debuff === 'allDown') tgt.buffs.defMod = 0.72;
        if (sk.debuff === 'atkDown' || sk.debuff === 'dualAtkDown' || sk.debuff === 'allDown') tgt.buffs.atkMod = 0.75;
        if (sk.debuff === 'mdefDown' || sk.debuff === 'dualDefDown' || sk.debuff === 'allDown') tgt.buffs.mdefMod = 0.72;
        if (sk.debuff === 'agiDown' || sk.debuff === 'allDown') tgt.buffs.agiMod = 0.72;
        extraNotes.push('能力下降');
      } else if (sk.type === 'ailment') {
        if (tryApplyAilment(actor, tgt, sk.ailment, sk.chance || 0.45)) {
          extraNotes.push(`${tgt.name}陷入${STATUS_AILMENTS[sk.ailment]?.name}`);
        }
      } else if (sk.type === 'fixed') {
        totalDmg += this._dealDamageToTarget(actor, tgt, sk.power || 40, {});
      } else if (sk.type === 'percent') {
        const pdmg = Math.max(1, Math.round(tgt.hp * (sk.ratio || 0.25) * (tgt.isBoss ? 0.35 : 1)));
        totalDmg += this._dealDamageToTarget(actor, tgt, pdmg, {});
      } else if (sk.type === 'magic' || sk.type === 'drainMagic') {
        let d = calcMagicDamage({
          skillPower: (sk.power || 32) * chargeMult,
          matk: atkSt.matk,
          mdef: defSt.mdef * (1 - (sk.ignoreMdef || 0)),
          elemMult,
          isDefending: tgt.defending,
        });
        const dealt = this._dealDamageToTarget(actor, tgt, d, { elemMult });
        totalDmg += dealt;
        if (sk.type === 'drainMagic' && dealt > 0) {
          const heal = Math.max(1, Math.round(dealt * 0.45));
          actor.hp = Math.min(atkSt.maxHp, actor.hp + heal);
        }
      } else {
        // phys | magicPhys | drain | steal | execute
        const isCrit = Math.random() < calcCritChance(atkSt.luk, atkSt.critBonus + (sk.critBonus || 0));
        let effMult = (sk.mult || 1.3) * chargeMult;
        if (sk.type === 'execute' && tgt.hp <= tgt.maxHp * (sk.threshold || 0.4)) effMult *= 1.4;
        const rawAtk = sk.type === 'magicPhys' ? Math.round((atkSt.atk + atkSt.matk * 0.65)) : atkSt.atk;
        let d = calcPhysicalDamage({
          atk: rawAtk,
          def: defSt.def * (1 - (sk.ignoreDef || 0)),
          skillMult: effMult,
          isCrit,
          isDefending: tgt.defending,
        });
        d = Math.round(d * elemMult);
        if (defSt.physDmgReduce) d = Math.max(1, Math.round(d * (1 - defSt.physDmgReduce)));
        const dealt = this._dealDamageToTarget(actor, tgt, d, { isCrit, elemMult, wakeSleep: true });
        totalDmg += dealt;

        if (sk.type === 'drain' && dealt > 0) {
          actor.hp = Math.min(atkSt.maxHp, actor.hp + Math.max(1, Math.round(dealt * 0.4)));
        } else if (sk.type === 'steal' && actor.side === 'player' && dealt > 0) {
          const stolen = Math.round(this.stage.baseGold * 0.45);
          state.gold += stolen;
          extraNotes.push(`掠奪${stolen}G`);
        }
      }

      if (sk.ailment && sk.type !== 'ailment') {
        if (tryApplyAilment(actor, tgt, sk.ailment, sk.chance || 0.4)) {
          extraNotes.push(`${STATUS_AILMENTS[sk.ailment]?.name}`);
        }
      }
      if (sk.debuff && sk.type !== 'debuff') {
        if (sk.debuff === 'defDown' || sk.debuff === 'dualDefDown') tgt.buffs.defMod = 0.78;
      }
    }

    const tail = extraNotes.length > 0 ? `（${extraNotes.slice(0, 2).join('・')}）` : '';
    if (totalDmg > 0) {
      this._pushLog(`${actor.name} 使出「${sk.name}」，共造成 ${totalDmg} 點傷害！${tail}`);
    } else {
      this._pushLog(`${actor.name} 使出「${sk.name}」！${tail}`);
    }
  }

  _processEndOfTurn() {
    // 1. 中毒每回合扣 8% HP 與 裝飾品／Boss 不屈加護每回合再生
    for (const p of this.players) {
      if (p.hp <= 0) continue;
      const st = getCombatStats(p);
      if ((p.member.ailments || []).includes('poison')) {
        const pd = Math.max(1, Math.round(st.maxHp * 0.08));
        p.hp = Math.max(1, p.hp - pd);
        const pos = this._getPlayerCenter(p.idx);
        this._spawnFloatText(pos.x, pos.y - 10, `毒 -${pd}`, '#c86bff', false);
      }
      if (st.regenPct > 0) {
        p.hp = Math.min(st.maxHp, p.hp + Math.max(1, Math.round(st.maxHp * st.regenPct)));
        p.mp = Math.min(st.maxMp, p.mp + Math.max(1, Math.round(st.maxMp * st.regenPct)));
      }
    }
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (e.omniCooldown > 0) e.omniCooldown -= 1;
      if (e.passiveRegen > 0) {
        const rg = Math.max(1, Math.round(e.maxHp * e.passiveRegen));
        e.hp = Math.min(e.maxHp, e.hp + rg);
      }
      if ((e.ailments || []).includes('poison')) {
        const pd = Math.max(1, Math.round(e.maxHp * 0.08));
        e.hp = Math.max(1, e.hp - pd);
      }
    }

    // 2. 檢查勝負
    if (this._checkBattleOutcome()) return;

    this.turnNumber += 1;
    this._beginCommandPhase();
  }

  _checkBattleOutcome() {
    const state = this.app.gameState;
    const anyEnemyAlive = this.enemies.some((e) => e.hp > 0);
    const anyPlayerAlive = this.players.some((p) => p.hp > 0);

    if (!anyEnemyAlive) {
      this.actionQueue = [];
      this.victorySummary = settleBattleVictory(state, this.stage, this.enemies, this.isBoss);
      this.app.audio?.playSfx(
        this.victorySummary.masters?.length > 0
          ? 'master'
          : this.victorySummary.levelUps?.length > 0
          ? 'levelup'
          : 'victory'
      );
      if (this.isBoss) {
        const boss = this.enemies[0];
        this.bossClearedName = boss.name;
        if (!state.clearedBosses) state.clearedBosses = [];
        if (!state.clearedBosses.includes(boss.id)) state.clearedBosses.push(boss.id);
        if (this.stage.id < 6 && state.unlockedStage <= this.stage.id) {
          state.unlockedStage = this.stage.id + 1;
        }
        if (boss.isTrueBoss) {
          state.trueEndingCleared = true;
        }
        writeSave(state, { type: 'church', stageId: state.unlockedStage, floor: 1 });
        this.app.refreshSavePreview();

        // 第二輪（NG+）專屬 Boss 戰敗驚愕自言自語彩蛋！
        if (state.cycle > 1 && boss.ngPlusDefeatQuote) {
          this.ngPlusQuoteText = boss.ngPlusDefeatQuote;
          this.phase = 'ngplus_quote';
          return true;
        }
      }
      this.phase = 'victory';
      return true;
    }

    if (!anyPlayerAlive) {
      this.actionQueue = [];
      this.app.audio?.playSfx('wipeout');
      this.wipeoutSummary = applyDqWipeoutPenalty(state);
      writeSave(state, { type: 'church', stageId: state.unlockedStage, floor: 1 });
      this.app.refreshSavePreview();
      this.phase = 'wipeout';
      return true;
    }

    return false;
  }

  update(dt) {
    for (const p of this.players) {
      if (p.shakeTimer > 0) p.shakeTimer = Math.max(0, p.shakeTimer - dt);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    }
    for (const e of this.enemies) {
      if (e.shakeTimer > 0) e.shakeTimer = Math.max(0, e.shakeTimer - dt);
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    }
    if (this.vfx) {
      this.vfx.progress += dt / 0.42;
      if (this.vfx.progress >= 1) this.vfx = null;
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].age += dt;
      this.floatTexts[i].y -= dt * 26;
      if (this.floatTexts[i].age >= this.floatTexts[i].life) {
        this.floatTexts.splice(i, 1);
      }
    }

    if (this.phase === 'executing') {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        if (this._checkBattleOutcome()) return;
        const next = this.actionQueue.shift();
        if (next) {
          this._executeQueuedItem(next);
        } else {
          this._beginCommandPhase();
        }
      }
    }
  }

  handleCommand(key) {
    const state = this.app.gameState;
    if (!state) return;

    if (this.phase === 'executing') {
      // 連按 A 可稍微加快戰鬥節奏
      if (key === 'CONFIRM') this.stepTimer = Math.min(this.stepTimer, 0.08);
      return;
    }

    if (this.phase === 'ngplus_quote') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        this.phase = 'victory';
      }
      return;
    }

    if (this.phase === 'victory') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        const isTrueBoss = Boolean(this.enemies[0]?.isTrueBoss);
        this.app.returnFromBattle({ outcome: 'victory', isBoss: this.isBoss, stageId: this.stage.id, isTrueBoss });
      }
      return;
    }

    if (this.phase === 'escaped') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        this.app.returnFromBattle({ outcome: 'escaped', isBoss: false, stageId: this.stage.id });
      }
      return;
    }

    if (this.phase === 'wipeout') {
      if (key === 'CONFIRM' || key === 'CANCEL') {
        this.app.returnFromBattle({ outcome: 'wipeout', isBoss: this.isBoss, stageId: this.stage.id });
      }
      return;
    }

    const activePlayer = this.players[this.activePlayerIdx];

    if (this.phase === 'cmd_main') {
      if (key === 'CANCEL') {
        const prev = this._findPrevCommandablePlayer(this.activePlayerIdx);
        if (prev !== -1) {
          this.activePlayerIdx = prev;
          this.cmdCursor = 0;
        }
        return;
      }
      if (key === 'UP') this.cmdCursor = (this.cmdCursor + MAIN_COMMANDS.length - 1) % MAIN_COMMANDS.length;
      else if (key === 'DOWN') this.cmdCursor = (this.cmdCursor + 1) % MAIN_COMMANDS.length;
      else if (key === 'CONFIRM') {
        const id = MAIN_COMMANDS[this.cmdCursor].id;
        if (id === 'attack') {
          this.pendingAction = { type: 'attack' };
          this.targetCursor = this.enemies.findIndex((e) => e.hp > 0);
          if (this.enemies.filter((e) => e.hp > 0).length <= 1) {
            this._commitPlayerAction({ type: 'attack', targetIdx: Math.max(0, this.targetCursor) });
          } else {
            this.phase = 'cmd_target_enemy';
          }
        } else if (id === 'skill') {
          this.subCursor = 0;
          this.phase = 'cmd_skill';
        } else if (id === 'defend') {
          this._commitPlayerAction({ type: 'defend' });
        } else if (id === 'item') {
          this.subCursor = 0;
          this.phase = 'cmd_item';
        } else if (id === 'flee') {
          if (this.isBoss) {
            this._pushLog('固定 Boss 決戰無法逃跑！');
          } else {
            this._commitPlayerAction({ type: 'flee' });
          }
        }
      }
      return;
    }

    if (this.phase === 'cmd_skill') {
      const skills = getMemberBattleSkills(activePlayer.member);
      if (key === 'CANCEL') {
        this.phase = 'cmd_main';
        return;
      }
      if (skills.length === 0) return;
      if (key === 'UP') this.subCursor = (this.subCursor + skills.length - 1) % skills.length;
      else if (key === 'DOWN') this.subCursor = (this.subCursor + 1) % skills.length;
      else if (key === 'CONFIRM') {
        const sk = skills[this.subCursor];
        const st = getCombatStats(activePlayer);
        const cost = Math.max(0, Math.round((sk.mp || 0) * (1 - st.mpCostReduce)));
        if (activePlayer.mp < cost) {
          this._pushLog(`MP 不足（需要 ${cost} MP）！`);
          return;
        }
        this.pendingAction = { type: 'skill', skill: sk };
        if (sk.target === 'all' || sk.target === 'random' || sk.target === 'self' || sk.target === 'allyAll') {
          this._commitPlayerAction(this.pendingAction);
        } else if (sk.target === 'allyOne' || sk.target === 'allyDead') {
          this.targetCursor = 0;
          this.phase = 'cmd_target_ally';
        } else {
          this.targetCursor = Math.max(0, this.enemies.findIndex((e) => e.hp > 0));
          if (this.enemies.filter((e) => e.hp > 0).length <= 1) {
            this._commitPlayerAction({ ...this.pendingAction, targetIdx: this.targetCursor });
          } else {
            this.phase = 'cmd_target_enemy';
          }
        }
      }
      return;
    }

    if (this.phase === 'cmd_item') {
      const items = this._getBattleItems(state);
      if (key === 'CANCEL') {
        this.phase = 'cmd_main';
        return;
      }
      if (items.length === 0) return;
      if (key === 'UP') this.subCursor = (this.subCursor + items.length - 1) % items.length;
      else if (key === 'DOWN') this.subCursor = (this.subCursor + 1) % items.length;
      else if (key === 'CONFIRM') {
        const chosen = items[this.subCursor];
        this.pendingAction = { type: 'item', itemId: chosen.id };
        if (chosen.item.category === 'attack') {
          if (chosen.item.target === 'all' || this.enemies.filter((e) => e.hp > 0).length <= 1) {
            this._commitPlayerAction({
              ...this.pendingAction,
              targetIdx: Math.max(0, this.enemies.findIndex((e) => e.hp > 0)),
            });
          } else {
            this.targetCursor = Math.max(0, this.enemies.findIndex((e) => e.hp > 0));
            this.phase = 'cmd_target_enemy';
          }
        } else {
          this.targetCursor = 0;
          this.phase = 'cmd_target_ally';
        }
      }
      return;
    }

    if (this.phase === 'cmd_target_enemy') {
      if (key === 'CANCEL') {
        this.phase = 'cmd_main';
        return;
      }
      const aliveIdx = this.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i !== -1);
      if (aliveIdx.length === 0) return;
      const curPos = Math.max(0, aliveIdx.indexOf(this.targetCursor));
      if (key === 'LEFT' || key === 'UP') {
        this.targetCursor = aliveIdx[(curPos + aliveIdx.length - 1) % aliveIdx.length];
      } else if (key === 'RIGHT' || key === 'DOWN') {
        this.targetCursor = aliveIdx[(curPos + 1) % aliveIdx.length];
      } else if (key === 'CONFIRM') {
        this._commitPlayerAction({ ...this.pendingAction, targetIdx: this.targetCursor });
      }
      return;
    }

    if (this.phase === 'cmd_target_ally') {
      if (key === 'CANCEL') {
        this.phase = 'cmd_main';
        return;
      }
      const len = this.players.length;
      if (key === 'LEFT' || key === 'UP') this.targetCursor = (this.targetCursor + len - 1) % len;
      else if (key === 'RIGHT' || key === 'DOWN') this.targetCursor = (this.targetCursor + 1) % len;
      else if (key === 'CONFIRM') {
        this._commitPlayerAction({ ...this.pendingAction, targetIdx: this.targetCursor });
      }
    }
  }

  _drawHpBar(ctx, x, y, w, h, ratio, color) {
    const c = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = '#05070f';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1b1d33';
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * c), h - 2);
  }

  // 上方正統 DQ 我方 3 格純狀態方格（不畫背部模型；輸入指令或出招時亮金框＋微抖）
  _renderDqPartyStatusBoxes(ctx) {
    const cardW = 110;
    const cardH = 84;
    for (let i = 0; i < 3; i++) {
      const p = this.players[i];
      const shake = p && p.shakeTimer > 0 ? Math.round(Math.sin(p.shakeTimer * 45) * 3) : 0;
      const x = 10 + i * 115 + shake;
      const y = 8;
      const isCmdActive = this.phase.startsWith('cmd_') && this.activePlayerIdx === i;
      const isTargetAlly = this.phase === 'cmd_target_ally' && this.targetCursor === i;

      drawSfcWindow(ctx, x, y, cardW, cardH, {
        fillTop: p && p.hitFlash > 0 ? '#6e1d2e' : isCmdActive || isTargetAlly ? '#28234a' : '#101b3e',
        fillBot: '#070b1c',
        highlight: Boolean(isCmdActive || isTargetAlly || (p && p.hp <= 0)),
        alpha: 0.96,
      });

      if (!p) {
        drawPixelText(ctx, '—', x + cardW / 2, y + 34, { size: 13, color: '#454e6b', align: 'center', bold: false });
        continue;
      }

      const st = getCombatStats(p);
      drawPixelText(ctx, p.name.slice(0, 5), x + 8, y + 8, {
        size: 12,
        color: p.hp <= 0 ? '#ff6b7a' : isCmdActive ? '#ffe866' : '#f2f6ff',
      });
      drawPixelText(ctx, `L${p.member.level}`, x + cardW - 8, y + 9, {
        size: 10,
        color: '#9ee8ff',
        align: 'right',
        bold: false,
      });

      drawPixelText(ctx, `H ${p.hp}/${st.maxHp}`, x + 8, y + 27, {
        size: 11,
        color: p.hp <= 0 ? '#ff6b7a' : p.hp < st.maxHp * 0.3 ? '#ffbe55' : '#8effb2',
        bold: false,
      });
      this._drawHpBar(ctx, x + 8, y + 41, cardW - 16, 4, p.hp / Math.max(1, st.maxHp), p.hp <= 0 ? '#ff4d6d' : '#4de88a');

      drawPixelText(ctx, `M ${p.mp}/${st.maxMp}`, x + 8, y + 49, {
        size: 11,
        color: '#8ae3ff',
        bold: false,
      });

      // 異常與防禦徽章
      const badges = [
        ...(p.member.ailments || []),
        ...Object.keys(p.tempAilments || {}),
      ];
      if (p.hp <= 0) {
        drawPixelText(ctx, '陣亡', x + 8, y + 66, { size: 10, color: '#ff5c72' });
      } else if (badges.length > 0) {
        const text = badges
          .slice(0, 3)
          .map((id) => STATUS_AILMENTS[id]?.icon || id)
          .join(' ');
        drawPixelText(ctx, text, x + 8, y + 66, { size: 10, color: STATUS_AILMENTS[badges[0]]?.color || '#ffe675' });
      } else if (p.defending) {
        drawPixelText(ctx, '防禦中', x + 8, y + 66, { size: 10, color: '#9cf5ff', bold: false });
      } else if (isCmdActive) {
        drawPixelText(ctx, '▶ 行動', x + 8, y + 66, { size: 10, color: '#ffe675' });
      }
    }
  }

  _renderStageAndEnemies(ctx, t) {
    drawSfcWindow(ctx, STAGE_RECT.x - 2, STAGE_RECT.y - 2, STAGE_RECT.w + 4, STAGE_RECT.h + 4, { alpha: 1 });

    // 背景：Boss 戰畫專屬固定 Boss 房；一般戰直接保留原本當下的第一人稱迷宮！
    if (this.isBoss) {
      drawBossRoomBackdrop(ctx, STAGE_RECT, this.stage, t);
    } else if (this.dungeonBg) {
      renderFirstPersonDungeon(
        ctx,
        STAGE_RECT,
        this.dungeonBg.stage,
        this.dungeonBg.floor,
        this.dungeonBg.player,
        { stepTimer: 0, bumpTimer: 0, poisonFlash: 0, trapFlash: 0, swirlProgress: 0 },
        t
      );
      // 微暗敵陣景深讓正面點陣更跳出
      ctx.fillStyle = 'rgba(5, 6, 16, 0.22)';
      ctx.fillRect(STAGE_RECT.x, STAGE_RECT.y, STAGE_RECT.w, STAGE_RECT.h);
    } else {
      ctx.fillStyle = '#0c1024';
      ctx.fillRect(STAGE_RECT.x, STAGE_RECT.y, STAGE_RECT.w, STAGE_RECT.h);
    }

    // 繪製敵人正面點陣（一般 3 人橫排 / 固定大型 Boss）
    if (this.isBoss && this.enemies[0]) {
      const boss = this.enemies[0];
      if (boss.hp > 0) {
        const c = this._getEnemyCenter(0);
        const sx = boss.shakeTimer > 0 ? Math.round(Math.sin(boss.shakeTimer * 48) * 5) : 0;
        drawBossSprite(ctx, boss.id, c.x, c.y + 12, 166, t, {
          hitFlash: boss.hitFlash > 0,
          shakeX: sx,
          phase2: boss.phase2,
          charging: boss.charging,
        });

        // Boss 名牌與雙層血條
        drawSfcWindow(ctx, 36, STAGE_RECT.y + 8, 288, 44, {
          fillTop: boss.phase2 ? '#4a1026' : '#1b1130',
          fillBot: '#090612',
          highlight: true,
          alpha: 0.9,
        });
        drawPixelText(ctx, `${boss.phase2 ? '★覺醒・' : ''}${boss.name}`, SCREEN_W / 2, STAGE_RECT.y + 15, {
          size: 13,
          color: boss.phase2 ? '#ff8aa3' : '#ffe675',
          align: 'center',
        });
        this._drawHpBar(ctx, 52, STAGE_RECT.y + 36, 256, 8, boss.hp / Math.max(1, boss.maxHp), boss.phase2 ? '#ff4275' : '#ff6b4a');
      }
    } else {
      this.enemies.forEach((e, idx) => {
        if (e.hp <= 0) return;
        const c = this._getEnemyCenter(idx);
        const sx = e.shakeTimer > 0 ? Math.round(Math.sin(e.shakeTimer * 48) * 4) : 0;
        drawEnemySprite(ctx, e.id, c.x, c.y, 106, t, {
          hitFlash: e.hitFlash > 0,
          shakeX: sx,
        });

        // 敵人名牌與迷你血條
        const isTargeted = this.phase === 'cmd_target_enemy' && this.targetCursor === idx;
        if (isTargeted) {
          const bob = Math.round(Math.sin(t * 10) * 3);
          drawPixelText(ctx, '▼', c.x, c.y - 72 + bob, { size: 15, color: '#ffe84d', align: 'center' });
        }
        ctx.fillStyle = isTargeted ? 'rgba(54, 42, 14, 0.85)' : 'rgba(8, 10, 22, 0.72)';
        ctx.fillRect(c.x - 42, c.y + 52, 84, 16);
        drawPixelText(ctx, e.name.slice(0, 6), c.x, c.y + 54, {
          size: 11,
          color: isTargeted ? '#ffe878' : '#f0f5ff',
          align: 'center',
        });
        this._drawHpBar(ctx, c.x - 34, c.y + 71, 68, 5, e.hp / Math.max(1, e.maxHp), '#ff5c72');
      });
    }

    // 飛出技能／道具特效動畫
    if (this.vfx) {
      drawBattleVfx(ctx, this.vfx);
    }

    // 復古像素傷害／治療跳字
    for (const ft of this.floatTexts) {
      drawPixelText(ctx, ft.text, ft.x, ft.y, {
        size: ft.big ? 18 : 15,
        color: ft.color,
        shadow: '#06070f',
        align: 'center',
      });
    }
  }

  _renderBottomPanels(ctx) {
    const state = this.app.gameState;
    const activePlayer = this.players[this.activePlayerIdx];

    // 實況訊息區（演出中全寬；選單中置於上方一條）
    if (this.phase === 'executing') {
      drawSfcWindow(ctx, 10, 350, 340, 198, { highlight: true, alpha: 0.95 });
      drawPixelText(ctx, `【第 ${this.turnNumber} 回合 戰鬥實況】`, 22, 364, { size: 14, color: '#ffe675' });
      this.logs.slice(0, 4).forEach((ln, idx) => {
        drawPixelText(ctx, ln.slice(0, 26), 22, 396 + idx * 32, {
          size: 13,
          color: idx === 0 ? '#ffffff' : '#b7c4e6',
          bold: idx === 0,
        });
      });
      drawPixelText(ctx, '（按 A 加速演出）', 338, 524, { size: 11, color: '#8f9dc2', align: 'right', bold: false });
      return;
    }

    // 上方單行戰鬥提示條
    drawSfcWindow(ctx, 10, 348, 340, 32, { fillTop: '#16132e', fillBot: '#090717' });
    const headline =
      this.phase === 'cmd_target_enemy'
        ? `◀▶選擇攻擊目標  A確定  B重選`
        : this.phase === 'cmd_target_ally'
        ? `◀▶選擇我方對象  A確定  B重選`
        : this.logs[0] || `請為 ${activePlayer?.name || ''} 選擇戰鬥指令`;
    drawPixelText(ctx, headline.slice(0, 28), SCREEN_W / 2, 357, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });

    // 左側：正統 DQ 5 指令窗（112px 寬）
    drawSfcWindow(ctx, 10, 386, 110, 164, { highlight: this.phase === 'cmd_main' });
    MAIN_COMMANDS.forEach((cmd, idx) => {
      const y = 398 + idx * 29;
      const sel = this.phase === 'cmd_main' && idx === this.cmdCursor;
      const disabled = cmd.id === 'flee' && this.isBoss;
      if (sel) {
        ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
        ctx.fillRect(16, y - 3, 98, 23);
        drawPixelText(ctx, '▶', 18, y, { size: 13, color: '#ffe159' });
      }
      drawPixelText(ctx, cmd.label, 36, y, {
        size: 14,
        color: disabled ? '#59617a' : sel ? '#fff2a6' : '#e8eeff',
        bold: sel,
      });
    });

    // 右側：子選單（技能／道具）或當前角色行動摘要
    drawSfcWindow(ctx, 126, 386, 224, 164, { highlight: this.phase === 'cmd_skill' || this.phase === 'cmd_item' });
    if (this.phase === 'cmd_skill' && activePlayer) {
      const skills = getMemberBattleSkills(activePlayer.member);
      const st = getCombatStats(activePlayer);
      const win = 5;
      const start = Math.max(0, Math.min(this.subCursor - 2, Math.max(0, skills.length - win)));
      for (let i = 0; i < win; i++) {
        const idx = start + i;
        if (idx >= skills.length) break;
        const sk = skills[idx];
        const y = 398 + i * 29;
        const sel = idx === this.subCursor;
        const cost = Math.max(0, Math.round((sk.mp || 0) * (1 - st.mpCostReduce)));
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(132, y - 3, 212, 23);
          drawPixelText(ctx, '▶', 135, y, { size: 12, color: '#ffe159' });
        }
        const tag = sk.inherited ? '★' : '';
        drawPixelText(ctx, `${tag}${sk.name}`, 151, y, {
          size: 12,
          color: activePlayer.mp < cost ? '#6b728c' : sel ? '#fff2a6' : '#e8eeff',
          bold: sel,
        });
        drawPixelText(ctx, `${cost}M`, 340, y + 1, {
          size: 11,
          color: activePlayer.mp >= cost ? '#8ae3ff' : '#ff7b89',
          align: 'right',
          bold: false,
        });
      }
    } else if (this.phase === 'cmd_item') {
      const items = this._getBattleItems(state);
      if (items.length === 0) {
        drawPixelText(ctx, '沒有可用戰鬥道具', 238, 456, { size: 13, color: '#8591b5', align: 'center', bold: false });
      } else {
        const win = 5;
        const start = Math.max(0, Math.min(this.subCursor - 2, Math.max(0, items.length - win)));
        for (let i = 0; i < win; i++) {
          const idx = start + i;
          if (idx >= items.length) break;
          const it = items[idx];
          const y = 398 + i * 29;
          const sel = idx === this.subCursor;
          if (sel) {
            ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
            ctx.fillRect(132, y - 3, 212, 23);
            drawPixelText(ctx, '▶', 135, y, { size: 12, color: '#ffe159' });
          }
          drawPixelText(ctx, it.item.name, 151, y, { size: 12, color: sel ? '#fff2a6' : '#e8eeff', bold: sel });
          drawPixelText(ctx, `x${it.qty}`, 340, y + 1, { size: 11, color: '#9ee8ff', align: 'right', bold: false });
        }
      }
    } else if (activePlayer) {
      drawPixelText(ctx, `指令對象：${activePlayer.name}`, 138, 400, { size: 14, color: '#ffe675' });
      drawPixelText(ctx, `第 ${this.turnNumber} 回合`, 138, 428, { size: 12, color: '#9ee8ff', bold: false });
      const skills = getMemberBattleSkills(activePlayer.member);
      drawPixelText(ctx, `可用技能：${skills.length} 招（含繼承技）`, 138, 454, { size: 12, color: '#cde4ff', bold: false });
      drawPixelText(ctx, `防禦：本回合受擊減傷 50%`, 138, 480, { size: 11, color: '#b4c2e6', bold: false });
      drawPixelText(ctx, 'B 返回上一位重選指令', 138, 514, { size: 11, color: '#8f9dc2', bold: false });
    }
  }

  _renderOutcomeOverlay(ctx) {
    if (this.phase === 'ngplus_quote') {
      ctx.fillStyle = 'rgba(6, 5, 14, 0.78)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 18, 178, 324, 188, { fillTop: '#331222', fillBot: '#16070f', highlight: true, alpha: 0.97 });
      drawPixelText(ctx, `【二輪 NG+ 彩蛋】${this.bossClearedName}`, SCREEN_W / 2, 198, {
        size: 13,
        color: '#ffe675',
        align: 'center',
      });
      // 自動換行顯示 Boss 驚愕自言自語
      const lines = [];
      for (let i = 0; i < this.ngPlusQuoteText.length; i += 18) {
        lines.push(this.ngPlusQuoteText.slice(i, i + 18));
      }
      lines.slice(0, 3).forEach((ln, idx) => {
        drawPixelText(ctx, ln, SCREEN_W / 2, 236 + idx * 28, {
          size: 14,
          color: '#ffdbe6',
          align: 'center',
          bold: false,
        });
      });
      drawPixelText(ctx, '按 A 繼續結算', SCREEN_W / 2, 336, { size: 12, color: '#9ee8ff', align: 'center', bold: false });
      return;
    }

    if (this.phase === 'victory' && this.victorySummary) {
      const v = this.victorySummary;
      ctx.fillStyle = 'rgba(5, 6, 16, 0.72)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 18, 126, 324, 286, { fillTop: '#16284a', fillBot: '#081024', highlight: true, alpha: 0.97 });
      drawPixelText(
        ctx,
        this.isBoss ? `★ 擊破 ${this.bossClearedName}！ ★` : '⚔ 戰鬥勝利！',
        SCREEN_W / 2,
        144,
        { size: 15, color: '#ffe866', align: 'center' }
      );
      drawPixelText(ctx, `獲得金幣：+${v.goldGain} G`, 36, 184, { size: 14, color: '#ffe878' });
      drawPixelText(ctx, `獲得經驗：+${v.expGain} EXP（主角 2×）`, 36, 212, { size: 13, color: '#9ee8ff', bold: false });
      drawPixelText(ctx, `獲得熟練：+${v.jpGain} JP（主角 1.5×）`, 36, 238, { size: 13, color: '#8effb2', bold: false });

      let ny = 272;
      for (const lv of v.levelUps.slice(0, 2)) {
        drawPixelText(ctx, `▲ ${lv}`, 36, ny, { size: 13, color: '#fff3a8' });
        ny += 24;
      }
      for (const ms of v.masters.slice(0, 2)) {
        drawPixelText(ctx, ms, 36, ny, { size: 13, color: '#ff9ee8' });
        ny += 24;
      }
      if (this.isBoss && this.stage.id < 6) {
        drawPixelText(ctx, `第 ${this.stage.id + 1} 大關傳送門已點亮解鎖！`, SCREEN_W / 2, 344, {
          size: 13,
          color: '#8effb2',
          align: 'center',
        });
      }
      drawYellowTemptButton(ctx, 76, 366, 208, 34, this.isBoss ? '凱旋返回魔族據點' : '繼續迷宮探索', true);
      return;
    }

    if (this.phase === 'escaped') {
      ctx.fillStyle = 'rgba(5, 6, 16, 0.65)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 40, 210, 280, 118, { highlight: true, alpha: 0.96 });
      drawPixelText(ctx, '成功脫離戰鬥！', SCREEN_W / 2, 232, { size: 16, color: '#9cf5ff', align: 'center' });
      drawYellowTemptButton(ctx, 84, 274, 192, 36, '返回迷宮探索', true);
      return;
    }

    if (this.phase === 'wipeout' && this.wipeoutSummary) {
      ctx.fillStyle = 'rgba(18, 4, 10, 0.85)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      drawSfcWindow(ctx, 20, 168, 320, 198, { fillTop: '#380e1a', fillBot: '#14050a', highlight: true, alpha: 0.97 });
      drawPixelText(ctx, '全隊倒下了……', SCREEN_W / 2, 188, { size: 17, color: '#ff7b89', align: 'center' });
      drawPixelText(ctx, `（DQ 式保護）損失一半金幣：-${this.wipeoutSummary.lostGold} G`, SCREEN_W / 2, 228, {
        size: 12,
        color: '#ffdce8',
        align: 'center',
        bold: false,
      });
      drawPixelText(ctx, '已獲得的等級、JP、Master 與裝備完整保留！', SCREEN_W / 2, 256, {
        size: 12,
        color: '#9ee8ff',
        align: 'center',
        bold: false,
      });
      drawYellowTemptButton(ctx, 72, 304, 216, 38, '於暗黑聖堂甦醒', true);
    }
  }

  render(ctx, t) {
    ctx.fillStyle = '#070812';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    this._renderDqPartyStatusBoxes(ctx);
    this._renderStageAndEnemies(ctx, t);
    this._renderBottomPanels(ctx);

    if (['ngplus_quote', 'victory', 'escaped', 'wipeout'].includes(this.phase)) {
      this._renderOutcomeOverlay(ctx);
    }
  }
}
