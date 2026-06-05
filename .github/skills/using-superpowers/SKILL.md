---
name: using-superpowers
description: >
  Apply a Superpowers-style delivery workflow: clarify intent, align on design,
  write a concrete plan, execute in small validated steps, and verify before completion.
  Use when: the task is ambiguous, spans multiple files, or could waste effort without structure.
argument-hint: "Describe the task, current uncertainty, and what outcome you want"
---

# using-superpowers — 啟動整體工作流

## 什麼時候用

- 需求還模糊，直接寫很容易返工
- 會改多個檔案、多個層次或多個服務
- 問題看起來像 bug，但根因還不明確
- 任務需要先設計、再拆步驟、再驗證

## 決策順序

1. 先判斷這是「設計問題」還是「已知實作問題」
2. 如果需求模糊，先進 `brainstorming`
3. 如果需求清楚但步驟多，先進 `writing-plans`
4. 如果是 bug，先進 `systematic-debugging`
5. 開工後優先遵守 `test-driven-development`
6. 完成前一定跑 `verification-before-completion`

## 本專案的使用方式

- Domain / CQRS / EF Core 類任務，再搭配 `ddd-aggregate`、`cqrs-handler`、`efcore-repository`
- 價格同步任務，再搭配 `price-sync`
- 損益計算任務，再搭配 `pnl-calculation`
- 如果任務可平行切割，再搭配 `subagent-driven-development`

## 完成標準

- 已選定本次任務應走的 workflow
- 已知道下一個 skill 是哪一個
- 沒有在需求模糊時直接跳去改碼