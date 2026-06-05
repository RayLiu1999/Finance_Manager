---
name: writing-plans
description: >
  Break an approved design into small executable tasks with explicit files, edits, and validation.
  Use when: the work spans multiple steps, files, or risks losing rigor during implementation.
argument-hint: "Describe the approved design or the feature to break down"
---

# writing-plans — 把工作拆成可執行任務

## 目標

把設計拆成短任務，每一步都明確到檔案、改動內容與驗證方式。

## 每個任務都要包含

- 目標：這一步要完成什麼
- 檔案：會動到哪些檔案
- 變更：新增、修改或刪除哪些內容
- 驗證：要跑哪個測試、型別檢查、build 或行為驗證

## 拆分原則

1. 每步盡量控制在 2 到 10 分鐘內能完成
2. 先做能建立回饋迴圈的步驟，例如測試、失敗重現、型別檢查
3. 大任務先拆出骨架，再拆局部實作
4. 不把多個不相干的變更塞進同一步

## 本專案的好拆法

- DB / Aggregate / Handler / Endpoint / Frontend 各自獨立成步驟
- 價格同步任務可拆為 provider、驗證、upsert、排程、API 五段
- PnL 任務可拆為公式、重建演算法、測試、報表輸出四段