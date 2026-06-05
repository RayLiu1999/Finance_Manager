---
name: requesting-code-review
description: >
  Perform a findings-first review before declaring work complete.
  Use when: a change is implemented and needs bug/risk/regression review.
argument-hint: "Describe the completed change or area to review"
---

# requesting-code-review — 完成前先找問題

## Review 重點順序

1. 行為是否符合原需求與計畫
2. 是否引入回歸、邊界條件漏洞、錯誤流程遺漏
3. 是否缺少必要測試或驗證
4. 是否違反專案架構規範

## 回報格式

- Findings first，按嚴重度排序
- 每個 finding 都要指出風險與對應檔案
- 沒有 finding 才可以說沒有問題

## 本專案特別檢查

- Endpoint 是否偷偷放了業務邏輯
- Handler 是否直接碰 DbContext
- Domain 是否用了例外控制流程
- Frontend 是否繞過 store 直接打 API