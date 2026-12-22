// 2.3 魔鍛黑市（360×560 滿版 SFC 裝備商店）：正式 SFC 魔焰熔爐室內背景、6 大關裝備與道具、換裝附角色立繪與數值預覽、半價出售

import { SCREEN_W, drawSfcWindow, drawPixelText } from '../core/sfcDraw.js';
import { drawShopInterior, drawDemonPortrait } from '../core/portraits.js';
import { canEquipItem, calcMemberStats, getEquipmentSlotType, getShopGearForStage } from '../core/partyLogic.js';
import { WEAPON_TYPES, ARMOR_TYPES, CONSUMABLES, ITEM_BY_ID } from '../data/equipment.js';
import { BALANCE_CONFIG } from '../data/balance.js';

const SHOP_TABS = [
  { id: 'buy_weapon', label: '武器' },
  { id: 'buy_armor', label: '防具' },
  { id: 'buy_acc', label: '飾品' },
  { id: 'buy_item', label: '道具' },
  { id: 'equip', label: '換裝' },
  { id: 'sell', label: '出售' },
];

export class ShopScene {
  constructor(app) {
    this.app = app;
    this.tabIndex = 0;
    this.cursor = 0;
    this.memberIndex = 0;
    this.msg = '◀▶切分頁  ▲▼選商品  A購買/裝備  B離開';
  }

  onEnter() {
    this.tabIndex = 0;
    this.cursor = 0;
    this.memberIndex = 0;
    this.msg = '魔族鍛造師：「奪回來的魔鐵都打好了，挑吧！」';
  }

  _getCurrentItems(state) {
    const tab = SHOP_TABS[this.tabIndex].id;
    const gear = getShopGearForStage(state.unlockedStage);
    if (tab === 'buy_weapon') return gear.weapons;
    if (tab === 'buy_armor') return gear.armors;
    if (tab === 'buy_acc') return gear.accessories;
    if (tab === 'buy_item') return CONSUMABLES;
    if (tab === 'equip') {
      const member = state.party[this.memberIndex] || state.party[0];
      const rows = [
        { kind: 'switch_member', label: `切換角色：${member.name}（按 A 換下一位）` },
      ];
      for (const [slot, slotLabel] of [
        ['weapon', '已裝武器'],
        ['armor', '已裝防具'],
        ['accessory', '已裝飾品'],
      ]) {
        const eqId = member.equipment?.[slot];
        if (eqId && ITEM_BY_ID[eqId]) {
          rows.push({ kind: 'unequip', slot, item: ITEM_BY_ID[eqId], label: `[卸下${slotLabel}] ${ITEM_BY_ID[eqId].name}` });
        }
      }
      state.armory.forEach((itemId, idx) => {
        const item = ITEM_BY_ID[itemId];
        if (!item) return;
        const ok = canEquipItem(member, item);
        rows.push({
          kind: 'equip_armory',
          armoryIdx: idx,
          item,
          canEquip: ok,
          label: `${ok ? '✓' : '✕'} ${item.name}`,
        });
      });
      return rows;
    }
    const sellRows = [];
    state.armory.forEach((itemId, idx) => {
      const item = ITEM_BY_ID[itemId];
      if (!item) return;
      sellRows.push({ kind: 'armory', armoryIdx: idx, item, sellPrice: Math.floor(item.price * 0.5) });
    });
    Object.entries(state.inventory || {}).forEach(([itemId, qty]) => {
      if (qty <= 0) return;
      const item = ITEM_BY_ID[itemId];
      if (!item) return;
      sellRows.push({ kind: 'inventory', itemId, qty, item, sellPrice: Math.floor(item.price * 0.5) });
    });
    return sellRows;
  }

  handleCommand(key) {
    const state = this.app.gameState;
    if (!state) return;

    if (key === 'CANCEL') {
      this.app.setScene('town');
      return;
    }
    if (key === 'LEFT') {
      this.tabIndex = (this.tabIndex + SHOP_TABS.length - 1) % SHOP_TABS.length;
      this.cursor = 0;
      return;
    }
    if (key === 'RIGHT') {
      this.tabIndex = (this.tabIndex + 1) % SHOP_TABS.length;
      this.cursor = 0;
      return;
    }

    const items = this._getCurrentItems(state);
    if (key === 'UP' && items.length > 0) {
      this.cursor = (this.cursor + items.length - 1) % items.length;
      return;
    }
    if (key === 'DOWN' && items.length > 0) {
      this.cursor = (this.cursor + 1) % items.length;
      return;
    }

    if (key === 'CONFIRM' && items.length > 0) {
      const tab = SHOP_TABS[this.tabIndex].id;
      const entry = items[this.cursor];
      if (!entry) return;

      if (tab === 'buy_weapon' || tab === 'buy_armor' || tab === 'buy_acc') {
        if (state.gold < entry.price) {
          this.msg = `金幣不足！需要 ${entry.price}G`;
          return;
        }
        state.gold -= entry.price;
        state.armory.push(entry.id);
        this.msg = `已購入「${entry.name}」放入裝備庫（到「換裝」穿戴）`;
      } else if (tab === 'buy_item') {
        if (state.gold < entry.price) {
          this.msg = `金幣不足！需要 ${entry.price}G`;
          return;
        }
        const curQty = state.inventory[entry.id] || 0;
        if (curQty >= BALANCE_CONFIG.maxItemStack) {
          this.msg = `「${entry.name}」已達持有上限 99 個！`;
          return;
        }
        state.gold -= entry.price;
        state.inventory[entry.id] = curQty + 1;
        this.msg = `已購入「${entry.name}」（現有 ${state.inventory[entry.id]} 個）`;
      } else if (tab === 'equip') {
        const member = state.party[this.memberIndex] || state.party[0];
        if (entry.kind === 'switch_member') {
          this.memberIndex = (this.memberIndex + 1) % state.party.length;
          this.cursor = 0;
          this.msg = `已切換換裝對象：${state.party[this.memberIndex].name}`;
        } else if (entry.kind === 'unequip') {
          member.equipment[entry.slot] = null;
          state.armory.push(entry.item.id);
          this.cursor = Math.max(0, this.cursor - 1);
          this.msg = `${member.name} 已卸下「${entry.item.name}」`;
        } else if (entry.kind === 'equip_armory') {
          if (!entry.canEquip) {
            this.msg = `${member.name} 的職業無法裝備「${entry.item.name}」！`;
            return;
          }
          const slot = getEquipmentSlotType(entry.item.id);
          const prevId = member.equipment[slot];
          state.armory.splice(entry.armoryIdx, 1);
          if (prevId) state.armory.push(prevId);
          member.equipment[slot] = entry.item.id;
          this.cursor = Math.min(this.cursor, this._getCurrentItems(state).length - 1);
          this.msg = `${member.name} 已裝備「${entry.item.name}」！`;
        }
      } else if (tab === 'sell') {
        if (entry.kind === 'armory') {
          state.armory.splice(entry.armoryIdx, 1);
          state.gold += entry.sellPrice;
          this.msg = `售出「${entry.item.name}」獲得 ${entry.sellPrice}G`;
        } else {
          state.inventory[entry.itemId] -= 1;
          if (state.inventory[entry.itemId] <= 0) delete state.inventory[entry.itemId];
          state.gold += entry.sellPrice;
          this.msg = `售出「${entry.item.name}」獲得 ${entry.sellPrice}G`;
        }
        const nextLen = this._getCurrentItems(state).length;
        this.cursor = Math.max(0, Math.min(this.cursor, nextLen - 1));
      }
    }
  }

  update() {}

  _describeItem(item, state) {
    if (!item) return '';
    if (item.desc) return item.desc;
    if (item.effect) return `裝飾品（零副作用）：${item.effect}`;
    const parts = [];
    if (item.kind && WEAPON_TYPES[item.kind]) parts.push(WEAPON_TYPES[item.kind]);
    if (item.kind && ARMOR_TYPES[item.kind]) parts.push(ARMOR_TYPES[item.kind]);
    if (item.atk) parts.push(`ATK+${item.atk}`);
    if (item.matk) parts.push(`MATK+${item.matk}`);
    if (item.heal) parts.push(`治癒+${item.heal}`);
    if (item.def) parts.push(`DEF+${item.def}`);
    if (item.mdef) parts.push(`MDEF+${item.mdef}`);
    if (item.mp) parts.push(`MP+${item.mp}`);
    const fitNames = state.party.filter((m) => canEquipItem(m, item)).map((m) => m.name.slice(0, 4));
    parts.push(`可裝:${fitNames.length ? fitNames.join('/') : '無'}`);
    return parts.join(' ');
  }

  render(ctx, t) {
    const state = this.app.gameState;
    if (!state) return;

    drawShopInterior(ctx, t);

    drawSfcWindow(ctx, 10, 8, 340, 32, { fillTop: '#36121b', fillBot: '#18070d', highlight: true, alpha: 0.9 });
    drawPixelText(ctx, `魔鍛黑市（第${state.unlockedStage}關商品）`, 20, 17, { size: 13, color: '#ffe570' });
    drawPixelText(ctx, `${state.gold}G`, 340, 17, { size: 13, color: '#9ee8ff', align: 'right' });

    // 6 分頁標籤
    const tabW = 56;
    SHOP_TABS.forEach((tab, idx) => {
      const x = 10 + idx * 57;
      const active = idx === this.tabIndex;
      drawSfcWindow(ctx, x, 46, tabW - 1, 30, {
        fillTop: active ? '#4a1d28' : '#11162e',
        fillBot: active ? '#260d14' : '#080b18',
        highlight: active,
        alpha: 0.92,
      });
      drawPixelText(ctx, tab.label, x + (tabW - 1) / 2, 54, {
        size: 12,
        color: active ? '#ffe878' : '#96a4c9',
        align: 'center',
      });
    });

    // 中上 y=80..186 保留 106px 空間完整露出魔焰熔爐與魔族鍛造師！

    const items = this._getCurrentItems(state);
    const tab = SHOP_TABS[this.tabIndex].id;
    const winSize = 6;
    const start = Math.max(0, Math.min(this.cursor - 2, Math.max(0, items.length - winSize)));

    drawSfcWindow(ctx, 10, 188, 340, 196, { alpha: 0.93 });
    if (items.length === 0) {
      drawPixelText(ctx, '目前沒有可顯示的裝備或道具', SCREEN_W / 2, 276, {
        size: 14,
        color: '#8e98b8',
        align: 'center',
        bold: false,
      });
    } else {
      for (let i = 0; i < winSize; i++) {
        const idx = start + i;
        if (idx >= items.length) break;
        const entry = items[idx];
        const y = 200 + i * 30;
        const sel = idx === this.cursor;
        if (sel) {
          ctx.fillStyle = 'rgba(255, 220, 82, 0.18)';
          ctx.fillRect(18, y - 4, 324, 24);
          drawPixelText(ctx, '▶', 22, y, { size: 13, color: '#ffe159' });
        }
        if (tab === 'equip') {
          drawPixelText(ctx, entry.label, 40, y, {
            size: 13,
            color: sel ? '#fff2a6' : entry.canEquip === false ? '#6d7591' : '#e6ecff',
            bold: sel,
          });
        } else if (tab === 'sell') {
          const qtyTag = entry.qty ? ` x${entry.qty}` : '';
          drawPixelText(ctx, `${entry.item.name}${qtyTag}`, 40, y, {
            size: 13,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
          drawPixelText(ctx, `+${entry.sellPrice}G`, 336, y, {
            size: 12,
            color: '#8effb2',
            align: 'right',
            bold: false,
          });
        } else {
          drawPixelText(ctx, entry.name, 40, y, {
            size: 13,
            color: sel ? '#fff2a6' : '#e6ecff',
            bold: sel,
          });
          drawPixelText(ctx, `${entry.price}G`, 336, y, {
            size: 12,
            color: state.gold >= entry.price ? '#ffe375' : '#ff7b89',
            align: 'right',
            bold: false,
          });
        }
      }
    }

    // 下方商品詳情／換裝立繪與數值預覽框
    drawSfcWindow(ctx, 10, 392, 340, 114, { fillTop: '#1c1224', fillBot: '#0a060f', alpha: 0.95 });
    const focused = items[this.cursor];
    if (tab === 'equip') {
      const m = state.party[this.memberIndex] || state.party[0];
      const curSt = calcMemberStats(m);
      let preview1 = `ATK ${curSt.atk}   DEF ${curSt.def}`;
      let preview2 = `MATK ${curSt.matk}  MDEF ${curSt.mdef}`;
      if (focused?.kind === 'equip_armory' && focused.canEquip) {
        const slot = getEquipmentSlotType(focused.item.id);
        const nextSt = calcMemberStats(m, { ...m.equipment, [slot]: focused.item.id });
        preview1 = `ATK ${curSt.atk}→${nextSt.atk}  DEF ${curSt.def}→${nextSt.def}`;
        preview2 = `MATK ${curSt.matk}→${nextSt.matk} MDEF ${curSt.mdef}→${nextSt.mdef}`;
      }
      drawDemonPortrait(ctx, m.jobId, 20, 410, 78, { highlight: m.isProtagonist });
      drawPixelText(ctx, `${m.name}（倉庫 ${state.armory.length} 件）`, 108, 404, { size: 13, color: '#ffe675' });
      drawPixelText(ctx, preview1, 108, 428, { size: 12, color: '#9cf5ff', bold: false });
      drawPixelText(ctx, preview2, 108, 450, { size: 12, color: '#9cf5ff', bold: false });
      drawPixelText(ctx, focused?.item ? this._describeItem(focused.item, state).slice(0, 20) : '按 A 切換隊員', 108, 474, {
        size: 11,
        color: '#d4dcfa',
        bold: false,
      });
    } else if (focused) {
      const it = focused.item || focused;
      drawPixelText(ctx, it.name, 22, 404, { size: 14, color: '#ffe675' });
      const desc = this._describeItem(it, state);
      drawPixelText(ctx, desc.slice(0, 25), 22, 432, { size: 13, color: '#cde8ff', bold: false });
      if (desc.length > 25) {
        drawPixelText(ctx, desc.slice(25, 50), 22, 456, { size: 13, color: '#cde8ff', bold: false });
      }
      if (desc.length > 50) {
        drawPixelText(ctx, desc.slice(50, 75), 22, 480, { size: 12, color: '#a8c2e8', bold: false });
      }
    }

    drawSfcWindow(ctx, 10, 514, 340, 36, { fillTop: '#1a0e21', fillBot: '#0b060f', alpha: 0.92 });
    drawPixelText(ctx, this.msg.slice(0, 26), SCREEN_W / 2, 524, {
      size: 12,
      color: '#ffe896',
      align: 'center',
      bold: false,
    });
  }
}
