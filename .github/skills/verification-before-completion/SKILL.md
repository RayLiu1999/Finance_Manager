---
name: verification-before-completion
description: >
  Verify the change with the narrowest meaningful executable checks before reporting completion.
  Use when: implementation appears done and you are about to summarize it.
argument-hint: "Describe what changed and what validation is available"
---

# verification-before-completion — 回報前先驗證

## 最低要求

- 跑過至少一個和本次改動直接相關的驗證
- 如果有更窄的測試，不要只看 diff
- 若無法執行驗證，要明確說出原因與風險

## 驗證順序

1. 直接覆蓋改動行為的測試或重現步驟
2. 該 slice 的 type-check、build、lint
3. 相鄰功能的 smoke check
4. 最後才是人工 diff 檢查

## 本專案常用驗證

- Backend：`dotnet test` 的窄 filter、`dotnet build`
- Frontend：`npm run type-check`、元件或 store 測試
- 文件 / skill / instruction：搜尋關鍵字、結構檢查、交叉連結檢查