---
trigger: always_on
---

# 本機 ⇄ GitHub 雲端雙向同步鐵則（全專案適用）

為確保 PC／Mac 電腦本機端、手機端與雲端 Remote Agent 之間的開發進度 100% 一致，**每次操作本專案必須嚴格遵守以下 Git 雙向同步紀律**：

1. **開始操作前（必先拉取最新進度）**：
   * 每次在 PC／Mac 本機端或雲端開啟新對話、開始任何修改／素材生成前，務必先執行：
     ```bash
     git fetch origin && git pull origin main
     ```
   * 確認工作區與 `origin/main` 完全同步；若雲端有新進度，必須先完整拉取合併後才可動工，禁止基於舊版覆蓋。

2. **完成操作後（必自動推送雲端）**：
   * 每完成任何程式碼修改、美術／音樂素材生成、文件更新或單一開發階段後，務必驗證打包無誤並自動執行：
     ```bash
     git add -A && git commit -m "<清楚的提交說明>" && git push origin main
     ```
   * 確保本機與 GitHub `plqazhhhhh-michael/brave-justice` 的 `main` 分支隨時 100% 一致，讓作者切換回手機端或另一台裝置時可立刻看到最新成果並驗收。
