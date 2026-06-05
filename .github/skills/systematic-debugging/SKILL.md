---
name: systematic-debugging
description: >
  Debug by reproducing the issue, narrowing the control path, forming a falsifiable hypothesis,
  and validating the smallest possible fix. Use when: a bug or mismatch is not fully understood.
argument-hint: "Describe the failing behavior, error, or mismatch you want to debug"
---

# systematic-debugging — 系統化偵錯

## 步驟

1. 重現：先拿到穩定可重現的錯誤或輸出差異
2. 收斂：找到實際控制行為的最近抽象，不做大範圍亂搜
3. 假說：提出一個可被推翻的局部假說
4. 驗證：跑最便宜、最能區分真假的檢查
5. 修復：只改與假說直接相關的最小範圍
6. 回歸：重跑剛剛那個驗證，再補一個鄰近驗證

## 規則

- 不要用猜的連續改三四個地方
- 不要把暫時 workaround 當成根因修復
- 驗證失敗就更新假說，不要硬撐原判斷

## 本專案常見切入點

- Portfolio 數字不對：先查 trade 排序、均成本、fee/tax、持倉歸零邏輯
- Price sync 異常：先查 provider 回傳、資料驗證、upsert 路徑、rate limit
- CQRS 行為不對：先查 endpoint → handler → aggregate 的控制流