# Google Flow 美術與 Flow Music 交接清單（PC／Mac 本機端專用）

> **給 PC／Mac 本機端 Antigravity 的執行指令**：  
> 本專案已依作者要求，在雲端環境停止使用粗糙程式色塊；請於 **PC／Mac 本機環境**優先調用已授權的 **Google Flow**（圖像）與 **Google Flow Music**（音樂）生成以下正式 **SFC 16-bit《DQ V／VI》×《FF V／VI》等級**美術素材，取代原本 `src/core/portraits.js` 與 `src/scenes/titleScene.js` 的簡陋方塊背景與立繪！
>
> **畫面空間升級要求（配合上 `3/4` ＋ 下 `1/4` 新版面）**：  
> * 目標裝置為 **iPhone 16（`393×852 pt`／`1179×2556 px @3x`）**。
> * 下方操作區已縮減為 `1/4`，上方主遊戲畫面擁有完整的 **`3/4` 空間（約 `383×550 pt`，比例約 `2:3`）**。
> * 載入真實 Google Flow 圖片素材後，請同步把畫布邏輯比例擴充為滿版 `3/4` 比例（如 `360×510` 邏輯座標 × `3x` = `1080×1530 px`），消除上下黑邊，讓 SFC 精緻背景、角色立繪與 DQ 視窗完整鋪滿整個 `3/4` 遊戲區！

---

## 一、統一視覺風格 Prompt 基底（SFC DQ V/VI × FF V/VI）

所有透過 **Google Flow** 生成的圖片統一套用以下風格關鍵字，確保全遊戲色調、線條與 16-bit 像素密度一致：

```text
Authentic 16-bit Super Famicom (SFC / SNES) JRPG pixel art, inspired by Dragon Quest V / VI and Final Fantasy V / VI, rich painterly pixel shading, clean dithering, crisp readable silhouettes, dramatic retro fantasy color palette, no blurry modern 3D rendering, no vector gradients, museum-grade classic Japanese RPG artwork
```

---

## 二、第一～二階段優先重製素材清單（請優先用 Google Flow 生成）

### A. 標題與 Logo（放至 `assets/images/ui/`）
| 檔名 | 比例 | 用途與 Google Flow 生成內容 |
| --- | :---: | --- |
| `title_bg_demon.png` | `3:4` | **標題主背景（標準版）**：SFC 16-bit 精細點陣插畫；深紫與緋紅漸層夜空、遠方地平線佇立輝煌卻虛偽的白金色人類王都聖殿、近景殘破哥德魔族古城斷崖上立著背對畫面披風飛揚的年輕魔王後裔（雙角、魔劍、暗紅披風）、空中飄散藍紫魔界鬼火；上方留空放置標題 Logo、下方留暗調空間放置 DQ 選單。 |
| `title_bg_true_end.png` | `3:4` | **標題背景（隱藏真結局彩蛋版）**：同構圖徹底翻轉為晴朗蔚藍天空、白雲、陽光灑落的翠綠魔界大草原與和平共存的城鎮遠景，致敬 SFC FF6／DQ6 破關大場面。 |
| `title_logo_brave_justice.png` | `16:9` | **主標題 Logo（去背透明或純色便於去背）**：致敬《勇者鬥惡龍》經典風格的**寬體、圓潤飽滿、厚黑描邊粗體 POP 英文立體字 `Brave Justice`**，烈焰金橘高光漸層與金屬立體厚度，SFC 16-bit 精細點陣質感。 |

### B. 魔族據點與三大建築室內背景（100% 魔族世界風格，放至 `assets/images/town/`）
| 檔名 | 比例 | 用途與 Google Flow 生成內容 |
| --- | :---: | --- |
| `town_hub.png` | `3:4` | **魔族據點城鎮全景**：100% 魔族與怪物奇幻城鎮（禁止人類陽光村莊感）；暗紫魔界夜空與赤月、哥德黑石街道、鬼火石燈籠、遠處殘破魔王宮、左中右分列「暗影酒場」「魔鍛黑市」「暗黑聖堂」三座極具辨識度的魔族建築與暗紅進軍傳送門。 |
| `tavern_interior.png` | `3:4` | **暗影酒場（魔族酒館室內）**：粗糙黑石與深色腐木牆、懸掛惡魔羊角吊燈、破損魔族戰旗、吧檯後威嚴又親切的老惡魔酒保、木酒桶與桌邊坐著 **3 位正在舉起冒綠煙魔藥杯聊天的魔族路人**（骷髏老兵、獨眼魔族酒鬼、史萊姆情報販子）。 |
| `shop_interior.png` | `3:4` | **魔鍛黑市（裝備店室內）**：滾燙紫紅魔焰熔爐、巨型黑鐵砧、牆面整齊陳列魔劍／巨斧／骨甲／奪回的人類戰利品與各色藥水瓶、肌肉虯結的魔族鍛造師手持鐵鎚立於爐前。 |
| `church_interior.png` | `3:4` | **暗黑聖堂（教會室內）**：哥德式黑石尖拱大廳、暗紫與深藍魔紋彩繪玻璃窗、莊嚴的魔神石像祭壇、空中漂浮的黑燭與幽藍火焰、身穿華麗黑紫法袍的魔族大祭司。 |

### C. 我方 27 種魔族職業 SFC 精緻立繪（放至 `assets/images/portraits/<jobId>.png`，皆 `1:1`）
採 SFC《DQ VI》／《FF VI》角色狀態頭像與半身立繪等級（高精細 16-bit 像素光影、鮮明表情與服裝細節）：
* **主角 6 職**：`demon_heir`（魔王後裔）、`demon_blade`（魔劍將軍）、`abyssal_warlock`（深淵術師）、`destroyer_fiend`（破壞魔神）、`void_archfiend`（虛空大賢魔）、`lord_of_demon_realm`（隱藏究極・魔界之主）。
* **下級魔族同伴 6 職**：`skeleton_soldier`、`goblin_rogue`、`imp`、`ghost_mage`、`heal_slime`、`night_bat`。
* **中級魔族同伴 6 職**：`armored_orc`、`shadow_wolf`、`flame_fiend`、`necromancer`、`alchemist_slime`、`succubus`。
* **一般上級 6 職**：`gargoyle_warlord`、`crimson_reaper`、`archdemon`、`abyssal_lich`、`abyssal_priest`、`nightmare_queen`。
* **複合型隱藏上級 3 職**：`demon_dragon_knight`（魔龍劍皇）、`netherworld_sage`（冥界大賢者）、`abyssal_paladin`（魔神聖騎）。

---

## 三、Google Flow Music 優先配樂清單（放至 `assets/audio/`）
* `bgm_title.mp3`：SFC 16-bit 交響風序曲（致敬 DQ 莊嚴進行曲帶魔族反叛氣息）
* `bgm_town.mp3`：SFC 16-bit 魔族據點小鎮旋律（神祕低沉卻帶團結溫暖感）
* `bgm_dungeon_1.mp3` ～ `bgm_dungeon_6.mp3`：六大主題迷宮專屬 SFC 探索配樂
* `bgm_battle.mp3` / `bgm_boss.mp3` / `bgm_final_boss.mp3` / `bgm_ending.mp3`

---

## 四、PC／Mac 本機端接手後之程式替換步驟
1. 用 **Google Flow** 依序產出上述第一、二階段素材存入 `assets/images/`（`ui/`、`town/`、`portraits/`）。
2. 建立 `src/core/assets.js` 圖片預載器，並在 `src/scenes/titleScene.js`、`townScene.js`、`tavernScene.js`、`shopScene.js`、`churchScene.js` 中將原本粗糙的色塊繪製全面替換為真正的 Google Flow SFC 圖像資源，同時將畫布邏輯比例調整為完整填滿上方 `3/4` 區域（`360×510` × `3x`）。
3. 更新 `scripts/build-standalone.mjs` 支援將 `assets/images/` 圖片轉為 Data URI（或直接由本機／GitHub Pages 載入），並 `git push` 回 `plqazhhhhh-michael/brave-justice` 讓手機端也能直接驗收！
