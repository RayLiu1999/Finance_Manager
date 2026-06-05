---
name: subagent-driven-development
description: >
  Use subagents to execute independent slices in parallel while keeping each slice scoped,
  reviewable, and easy to verify. Use when: the work is multi-step and naturally separable.
argument-hint: "Describe the plan and which parts can be delegated independently"
---

# subagent-driven-development — 讓子代理分工，但不要失控

## 什麼時候適合

- 前後端或多個檔案群可以分開做
- 需要大量搜尋、比對或讀文件
- 有明確子任務，且每個子任務都有獨立輸出

## 委派規則

1. 每個子代理只做一個清楚切片
2. Prompt 必須包含範圍、限制、驗證方式、要回報的內容
3. 能平行的才平行，互相依賴的不要硬拆
4. 主代理必須再做一次整體驗證與 review

## 本專案的常見拆法

- `Backend Agent`：Command/Handler/Endpoint
- `Database Agent`：schema、migration、index
- `Frontend Agent`：頁面、store、元件
- `Data Pipeline Agent`：provider、排程、資料同步