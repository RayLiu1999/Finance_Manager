---
name: using-git-worktrees
description: >
  Decide when a task should run in an isolated worktree or branch to reduce risk and allow parallel work.
  Use when: the change is large, risky, or needs clean separation from ongoing edits.
argument-hint: "Describe the change, current branch state, and whether isolation is needed"
---

# using-git-worktrees — 先隔離再動手

## 什麼時候需要

- 當前工作樹很髒，容易互相干擾
- 任務大、風險高、需要長時間開發
- 需要與另一條變更平行推進

## 決策原則

1. 小修小補可直接在現有工作樹進行
2. 跨層大改或高風險重構，優先考慮 worktree / branch 隔離
3. 若使用者沒有要求動 git 結構，不主動建立分支，但要明確提出建議

## 本專案建議

- Migration、架構重構、跨前後端整包功能，適合隔離開發
- 單一 instruction / skill / 文件修正，通常不需要 worktree