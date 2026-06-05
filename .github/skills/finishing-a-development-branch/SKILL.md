---
name: finishing-a-development-branch
description: >
  Close out a completed change by summarizing validation, surfacing risks, and choosing the next git action.
  Use when: implementation is done and you are preparing to hand off, merge, or stop.
argument-hint: "Describe what changed and what git outcome you need next"
---

# finishing-a-development-branch — 收尾與交付

## 收尾清單

1. 確認所有已承諾的驗證都已完成
2. 列出仍未解的風險、假設或待辦
3. 摘要本次變更對使用者或系統的影響
4. 明確提出下一步：保留、繼續、開 PR、或合併

## 本專案特別注意

- 不要把未驗證的假設包裝成已完成
- 如果 migration、schema 或 API contract 有變，要明說
- 如果沒跑測試，也要在交付說明裡直接講