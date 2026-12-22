---
trigger: always_on
description: 本專案強制規則：優先使用 Google Flow / Flow Music 點數（嚴禁誤用 gemini-api）＋ SFC 16-bit 美術品質鐵則
---

# 圖像與音樂素材生成優先規則 ＋ SFC 美術品質鐵則（全專案適用）

1. **優先順序（Google Flow 優先，用完才用 API）**：
   * 製作任何圖像、立繪、背景、動畫與音樂素材時，**一律優先使用 Google Flow 與 Google Flow Music（網頁端訂閱點數）**；必須等到其點數／額度全部用光後，才可以改用 Gemini API（`gemini-api` CLI）或其他（Audio／內建生圖等）點數。
   * **嚴禁將本機 `gemini-api` CLI 誤認為 Google Flow！** `gemini-api` 扣的是 Google AI Studio / GCP API 贈金與帳單；在 PC／Mac 本機端應優先透過**內建瀏覽器操作 Google Flow / Flow Music 網頁**，不得以沒有 CLI 為由未經同意改扣 `gemini-api`。
2. **無法使用 Flow 時必須先確認／提醒切換電腦端**：
   * 若目前處於手機版或雲端 Remote Agent 環境，無法操作 Google Flow / Flow Music 時，**禁止擅自改用其他點數直接生成正式素材**，必須直接告知使用者切換到 PC／Mac 電腦本機模式（This Computer）繼續操作，或明確詢問是否授權改用 Gemini API。
3. **SFC 16-bit 美術品質鐵則（嚴禁簡陋方塊敷衍）**：
   * **禁止使用幾顆粗糙的程式幾何方塊／色塊充當遊戲背景、人物或立繪！**
   * 所有標題背景、城鎮與三大建築室內背景、六大關迷宮／Boss 房背景、角色立繪與敵人立繪，皆須達到真正 **SFC（Super Famicom 16-bit）《勇者鬥惡龍 V／VI》×《太空戰士 V／VI》精細點陣像素美術與高雅配色水準**，並完整填滿上方 `3/4` 主遊戲畫面空間（不留浪費空間的黑邊）。
