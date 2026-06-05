---
name: executing-plans
description: >
  Execute an approved implementation plan step by step with checkpoints and immediate validation.
  Use when: a plan already exists and the next priority is disciplined execution.
argument-hint: "Describe the approved plan or current task list to execute"
---

# executing-plans — 照計畫落地

## 執行原則

1. 一次只做一個當前步驟
2. 每做完一步就跑最窄驗證
3. 驗證失敗先修當前 slice，不要跳去下一步
4. 若新資訊推翻原計畫，只局部更新，不重開整個流程

## 每一步至少要有

- 明確的目標檔案或符號
- 最小必要改動
- 一個能證明這一步是否正確的檢查

## 本專案適用方式

- Command → Handler → Endpoint → Test 這種連續鏈路，最適合逐步執行
- Frontend store / view / route 也應逐步驗證，不要一次全改