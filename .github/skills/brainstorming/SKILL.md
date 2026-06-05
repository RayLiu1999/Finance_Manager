---
name: brainstorming
description: >
  Refine a rough request into an agreed design with constraints, tradeoffs, acceptance criteria,
  and a clear next step. Use when: the user asks for a feature, redesign, or architecture decision.
argument-hint: "Describe the rough feature or problem and any known constraints"
---

# brainstorming — 先把需求講清楚

## 目標

把「想做什麼」收斂成「要交付什麼」，避免在設計未定時直接寫碼。

## 必做輸出

- 問題定義：要解決什麼、不要解決什麼
- 約束條件：技術棧、相容性、時間、風格限制
- 方案比較：至少列出主方案與一個備選方案
- 驗收標準：完成時必須看到什麼結果

## 工作方式

1. 先確認真正目標，不要只照表面需求回答
2. 有歧義就問少量高價值問題
3. 方案分塊呈現，讓使用者容易逐段確認
4. 設計未獲確認前，不進入大規模實作

## 本專案特別注意

- Backend 必須符合 Clean Architecture + DDD + CQRS
- Endpoint 只負責 `sender.Send()`，不放業務邏輯
- Frontend API 呼叫必須走 Pinia store，不直接在元件打 axios
- 資料庫變更優先考慮 EF Core migration 與既有 naming 規範