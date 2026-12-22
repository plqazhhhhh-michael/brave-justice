// 三格裝備系統（武器 5 類 33 把／防具 3 類 21 件／裝飾品 18 件零副作用）＋ 16 種 FF 風格回復／攻擊／復活消耗品

export const WEAPON_TYPES = {
  sword: '魔劍',
  axe: '重斧',
  dagger: '暗刃',
  staff: '魔杖',
  relic: '祭器',
};

export const ARMOR_TYPES = {
  heavy: '重魔甲',
  light: '暗影輕甲',
  robe: '深淵魔袍',
};

export const WEAPONS = [
  // ⚔️ 魔劍（1～6 關）
  { id: 'wpn_sword_1', name: '鏽蝕魔短劍', kind: 'sword', stage: 1, price: 60, atk: 8 },
  { id: 'wpn_sword_2', name: '黑鐵長劍', kind: 'sword', stage: 2, price: 180, atk: 16 },
  { id: 'wpn_sword_3', name: '暗影魔刃', kind: 'sword', stage: 3, price: 420, atk: 26, matk: 6 },
  { id: 'wpn_sword_4', name: '血紋大劍', kind: 'sword', stage: 4, price: 950, atk: 38, matk: 10 },
  { id: 'wpn_sword_5', name: '獄炎魔劍', kind: 'sword', stage: 5, price: 2100, atk: 52, matk: 16 },
  { id: 'wpn_sword_6', name: '深淵霸王劍', kind: 'sword', stage: 6, price: 4500, atk: 68, matk: 22 },

  // 🪓 重斧（1～6 關）
  { id: 'wpn_axe_1', name: '骨製手斧', kind: 'axe', stage: 1, price: 75, atk: 10 },
  { id: 'wpn_axe_2', name: '獸人戰斧', kind: 'axe', stage: 2, price: 210, atk: 20 },
  { id: 'wpn_axe_3', name: '碎石重錘', kind: 'axe', stage: 3, price: 480, atk: 32 },
  { id: 'wpn_axe_4', name: '處刑巨斧', kind: 'axe', stage: 4, price: 1080, atk: 46 },
  { id: 'wpn_axe_5', name: '冥鐵破壞錘', kind: 'axe', stage: 5, price: 2350, atk: 62 },
  { id: 'wpn_axe_6', name: '滅世魔神斧', kind: 'axe', stage: 6, price: 4900, atk: 80 },

  // 🗡️ 暗刃（1～6 關）
  { id: 'wpn_dagger_1', name: '哥布林匕首', kind: 'dagger', stage: 1, price: 55, atk: 6, agi: 3 },
  { id: 'wpn_dagger_2', name: '毒牙彎刀', kind: 'dagger', stage: 2, price: 170, atk: 13, crit: 0.05 },
  { id: 'wpn_dagger_3', name: '影狼利爪', kind: 'dagger', stage: 3, price: 400, atk: 22, agi: 6 },
  { id: 'wpn_dagger_4', name: '暗月雙刃', kind: 'dagger', stage: 4, price: 900, atk: 33, crit: 0.1 },
  { id: 'wpn_dagger_5', name: '死神小鐮', kind: 'dagger', stage: 5, price: 1980, atk: 46, crit: 0.14 },
  { id: 'wpn_dagger_6', name: '血月絕影爪', kind: 'dagger', stage: 6, price: 4300, atk: 60, agi: 12, crit: 0.18 },

  // 🔮 魔杖（1～6 關）
  { id: 'wpn_staff_1', name: '枯木魔杖', kind: 'staff', stage: 1, price: 60, matk: 9, mp: 5 },
  { id: 'wpn_staff_2', name: '骷髏法杖', kind: 'staff', stage: 2, price: 185, matk: 18, mp: 10 },
  { id: 'wpn_staff_3', name: '煉獄紅玉杖', kind: 'staff', stage: 3, price: 430, matk: 29, mp: 18 },
  { id: 'wpn_staff_4', name: '冥魂魔典', kind: 'staff', stage: 4, price: 980, matk: 42, mp: 26 },
  { id: 'wpn_staff_5', name: '虛空水晶杖', kind: 'staff', stage: 5, price: 2150, matk: 58, mp: 36 },
  { id: 'wpn_staff_6', name: '終焉深淵權杖', kind: 'staff', stage: 6, price: 4600, matk: 76, mp: 48 },

  // 🏺 祭器（1～6 關）
  { id: 'wpn_relic_1', name: '黏液陶瓶', kind: 'relic', stage: 1, price: 60, heal: 8, mp: 8 },
  { id: 'wpn_relic_2', name: '幽火提燈', kind: 'relic', stage: 2, price: 180, heal: 16, mp: 14 },
  { id: 'wpn_relic_3', name: '魅影魔鈴', kind: 'relic', stage: 3, price: 420, heal: 26, mp: 22 },
  { id: 'wpn_relic_4', name: '黑聖杯', kind: 'relic', stage: 4, price: 960, heal: 38, mp: 30 },
  { id: 'wpn_relic_5', name: '深淵香爐', kind: 'relic', stage: 5, price: 2100, heal: 52, mp: 40 },
  { id: 'wpn_relic_6', name: '魔神祝福聖器', kind: 'relic', stage: 6, price: 4550, heal: 68, mp: 55 },

  // 👑 傳說稀有武器（3 把）
  { id: 'wpn_legend_overlord', name: '魔界王之聖魔劍', kind: 'sword', stage: 6, rare: true, exclusiveJob: 'lord_of_demon_realm', price: 9800, atk: 88, matk: 88, mp: 40 },
  { id: 'wpn_legend_dragon', name: '真・魔龍牙劍', kind: 'sword', stage: 6, rare: true, price: 8500, atk: 82, matk: 45, crit: 0.1 },
  { id: 'wpn_legend_tome', name: '冥界真理之書', kind: 'staff', stage: 6, rare: true, price: 8500, matk: 90, heal: 45, mp: 65 },
];

export const ARMORS = [
  // 🛡️ 重魔甲
  { id: 'arm_heavy_1', name: '拼湊骨甲', kind: 'heavy', stage: 1, price: 65, def: 7 },
  { id: 'arm_heavy_2', name: '黑鐵胸甲', kind: 'heavy', stage: 2, price: 195, def: 15 },
  { id: 'arm_heavy_3', name: '獸人重鎧', kind: 'heavy', stage: 3, price: 460, def: 25 },
  { id: 'arm_heavy_4', name: '石像鬼魔甲', kind: 'heavy', stage: 4, price: 1020, def: 37, mdef: 14 },
  { id: 'arm_heavy_5', name: '黑曜聖魔鎧', kind: 'heavy', stage: 5, price: 2250, def: 52, mdef: 22 },
  { id: 'arm_heavy_6', name: '深淵霸王重鎧', kind: 'heavy', stage: 6, price: 4700, def: 70, mdef: 32 },

  // 🧥 暗影輕甲
  { id: 'arm_light_1', name: '破舊魔皮衣', kind: 'light', stage: 1, price: 55, def: 5, agi: 2 },
  { id: 'arm_light_2', name: '夜行斗篷', kind: 'light', stage: 2, price: 170, def: 11, evade: 0.05 },
  { id: 'arm_light_3', name: '影狼皮甲', kind: 'light', stage: 3, price: 410, def: 19, agi: 5, evade: 0.07 },
  { id: 'arm_light_4', name: '魅影鎖子衣', kind: 'light', stage: 4, price: 920, def: 28, agi: 7, evade: 0.1 },
  { id: 'arm_light_5', name: '血月刺客裝', kind: 'light', stage: 5, price: 2050, def: 40, agi: 10, evade: 0.13 },
  { id: 'arm_light_6', name: '虛空幻影戰衣', kind: 'light', stage: 6, price: 4350, def: 54, agi: 14, evade: 0.16 },

  // 👘 深淵魔袍
  { id: 'arm_robe_1', name: '暗紋布袍', kind: 'robe', stage: 1, price: 55, def: 4, mdef: 7, mp: 5 },
  { id: 'arm_robe_2', name: '幽靈法衣', kind: 'robe', stage: 2, price: 175, def: 9, mdef: 15, mp: 12 },
  { id: 'arm_robe_3', name: '紅焰魔導袍', kind: 'robe', stage: 3, price: 420, def: 15, mdef: 25, mp: 20 },
  { id: 'arm_robe_4', name: '死靈大法袍', kind: 'robe', stage: 4, price: 940, def: 22, mdef: 38, mp: 30 },
  { id: 'arm_robe_5', name: '大祭司黑聖衣', kind: 'robe', stage: 5, price: 2100, def: 31, mdef: 54, mp: 42 },
  { id: 'arm_robe_6', name: '終焉星界法袍', kind: 'robe', stage: 6, price: 4450, def: 42, mdef: 72, mp: 56 },

  // 👑 傳說防具（3 件）
  { id: 'arm_legend_heir', name: '魔王遺產之鎧', kind: 'heavy', stage: 6, rare: true, protagonistOnly: true, price: 9500, def: 82, mdef: 82, hp: 80 },
  { id: 'arm_legend_dragon', name: '魔龍鱗鎧', kind: 'heavy', stage: 6, rare: true, price: 8200, def: 85, mdef: 48, elemResist: ['fire', 'ice'] },
  { id: 'arm_legend_oracle', name: '深淵神諭法袍', kind: 'robe', stage: 6, rare: true, price: 8200, def: 52, mdef: 88, mp: 75 },
];

// 18 件零負面副作用裝飾品（全職業通用）
export const ACCESSORIES = [
  { id: 'acc_1_bone', name: '堅骨護符', stage: 1, price: 90, def: 5, hp: 15, desc: '物防+5、HP+15' },
  { id: 'acc_1_fang', name: '粗製魔牙鍊', stage: 1, price: 90, atk: 4, matk: 4, desc: '物攻+4、魔攻+4' },
  { id: 'acc_1_coin', name: '哥布林幸運幣', stage: 1, price: 110, goldBonus: 0.15, desc: '戰後金幣+15%' },

  { id: 'acc_2_blood', name: '鮮血小石', stage: 2, price: 220, hp: 30, desc: 'HP 上限+30' },
  { id: 'acc_2_claw', name: '銳爪指環', stage: 2, price: 240, crit: 0.06, desc: '暴擊率+6%' },
  { id: 'acc_2_slime', name: '解毒史萊姆核', stage: 2, price: 260, immune: ['poison'], desc: '免疫中毒' },

  { id: 'acc_3_wing', name: '疾風蝙蝠翼', stage: 3, price: 520, agi: 8, evade: 0.05, desc: '速度+8、迴避+5%' },
  { id: 'acc_3_ruby', name: '魔力紅寶戒', stage: 3, price: 540, matk: 10, mp: 15, desc: '魔攻+10、MP+15' },
  { id: 'acc_3_stone', name: '抗麻魔石', stage: 3, price: 560, immune: ['paralyze'], desc: '免疫麻痺' },

  { id: 'acc_4_seal', name: '鐵壁魔印', stage: 4, price: 1100, physDmgReduce: 0.12, desc: '物傷減免 12%' },
  { id: 'acc_4_flame', name: '暗焰魔紋章', stage: 4, price: 1150, matkPct: 0.12, desc: '魔攻+12%' },
  { id: 'acc_4_earring', name: '清醒耳環', stage: 4, price: 1200, immune: ['confuse', 'sleep', 'blind'], desc: '免疫混亂／睡眠／目盲' },

  { id: 'acc_5_mirror', name: '魔神護心鏡', stage: 5, price: 2400, dualDefPct: 0.12, trapHalf: true, immune: ['silence'], desc: '雙防+12%、陷阱減半、免沉默' },
  { id: 'acc_5_rage', name: '狂戰血戒', stage: 5, price: 2450, atkPct: 0.15, crit: 0.06, desc: '物攻+15%、暴擊+6%' },
  { id: 'acc_5_eye', name: '大賢者魔眼', stage: 5, price: 2500, mpCostReduce: 0.15, desc: '技能 MP 消耗 -15%' },

  { id: 'acc_6_core', name: '不屈魔核', stage: 6, price: 5200, regenPct: 0.05, desc: '每回合回 5% HP 與 MP' },
  { id: 'acc_6_crown', name: '深淵皇冠', stage: 6, price: 5500, allStatPct: 0.1, desc: '全能力+10%' },
  { id: 'acc_6_emblem', name: '魔界霸者徽章', stage: 6, price: 6200, immuneAll: true, dualAtkPct: 0.12, desc: '全異常免疫＋雙攻+12%' },
];

// 16 種消耗品（回復／復活／FF 風格攻擊道具／解狀態與歸城）
export const CONSUMABLES = [
  // ❤️ 回復
  { id: 'item_hp_1', name: '魔藥草', category: 'heal', stage: 1, price: 18, hp: 45, fieldUsable: true, desc: '回復單體 45 HP' },
  { id: 'item_hp_2', name: '紅魔藥水', category: 'heal', stage: 3, price: 65, hp: 150, fieldUsable: true, desc: '回復單體 150 HP' },
  { id: 'item_hp_3', name: '深淵靈藥', category: 'heal', stage: 5, price: 220, hp: 400, fieldUsable: true, desc: '回復單體 400 HP' },
  { id: 'item_mp_1', name: '魔力露水', category: 'heal', stage: 1, price: 45, mp: 30, fieldUsable: true, desc: '回復單體 30 MP' },
  { id: 'item_mp_2', name: '濃縮魔泉', category: 'heal', stage: 4, price: 180, mp: 90, fieldUsable: true, desc: '回復單體 90 MP' },
  { id: 'item_elixir', name: '魔界聖靈藥', category: 'heal', stage: 5, rare: true, price: 900, fullRestore: true, fieldUsable: true, desc: '單體 HP/MP 100% 全滿' },

  // 🕊️ 復活（FF 鳳凰尾巴系）
  { id: 'item_revive_1', name: '返魂魔石', category: 'revive', stage: 2, price: 140, reviveRatio: 0.4, fieldUsable: true, desc: '復活同伴並回復 40% HP' },
  { id: 'item_revive_2', name: '深淵不死羽', category: 'revive', stage: 5, rare: true, price: 680, reviveRatio: 1.0, fieldUsable: true, desc: '復活同伴並回復 100% HP' },

  // 💥 FF 風格戰鬥攻擊道具（不耗 MP、無視封魔沉默）
  { id: 'item_atk_fire_1', name: '炎魔爆彈', category: 'attack', element: 'fire', stage: 1, price: 55, power: 55, target: 'one', desc: '敵單體火屬性傷害' },
  { id: 'item_atk_fire_2', name: '煉獄魔彈', category: 'attack', element: 'fire', stage: 4, price: 240, power: 135, target: 'all', desc: '敵全體高量火屬性傷害' },
  { id: 'item_atk_ice', name: '極寒冰晶', category: 'attack', element: 'ice', stage: 2, price: 120, power: 85, target: 'all', desc: '敵全體冰屬性傷害（南極之風系）' },
  { id: 'item_atk_thunder', name: '雷鳴魔珠', category: 'attack', element: 'thunder', stage: 2, price: 125, power: 85, target: 'all', desc: '敵全體雷傷（專破重甲騎士）' },
  { id: 'item_atk_dark', name: '深淵暗玉', category: 'attack', element: 'dark', stage: 4, price: 260, power: 145, target: 'all', desc: '敵全體暗傷（專剋人類聖職）' },
  { id: 'item_atk_fixed', name: '破甲魔雷', category: 'attack', element: 'none', stage: 3, price: 180, fixedDamage: 120, target: 'one', desc: '敵單體無視防禦固定 120 傷害' },

  // ✨ 解狀態與探索
  { id: 'item_antidote', name: '萬能魔液', category: 'utility', stage: 1, price: 30, cleanseAll: true, fieldUsable: true, desc: '解除單體所有異常狀態' },
  { id: 'item_escape', name: '歸城煙霧', category: 'utility', stage: 1, price: 40, escapeDungeon: true, fieldUsable: true, desc: '迷宮探索中立即傳回魔族據點' },
];

export const ITEM_BY_ID = Object.fromEntries(
  [...WEAPONS, ...ARMORS, ...ACCESSORIES, ...CONSUMABLES].map((it) => [it.id, it]),
);
