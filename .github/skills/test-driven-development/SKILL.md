---
name: test-driven-development
description: >
  Follow RED-GREEN-REFACTOR with the narrowest useful test first.
  Use when: implementing or fixing behavior where an executable check can be written first.
argument-hint: "Describe the behavior to add or bug to fix"
---

# test-driven-development — 先紅再綠

## 核心流程

1. RED：先寫會失敗的測試，或先重現失敗行為
2. GREEN：只寫剛好讓測試通過的最小改動
3. REFACTOR：在測試保護下整理命名、抽取共用邏輯、刪除重複

## 如果很難先寫測試

- 至少先建立最窄的可執行驗證
- 例如單一 handler test、單一 service test、單一 type-check、單一 endpoint smoke check
- 若連這些都沒有，必須在回報時說清楚缺口

## 避免的反模式

- 先寫一大坨實作再回頭補測試
- 一次改太多，導致失敗時不知道是哪個改動造成
- 用過寬的整包測試取代窄測試，讓回饋過慢

## 本專案優先順序

- Domain 演算法：單元測試優先
- Handler：Application test 或最窄 integration test
- Frontend：型別檢查與 component/store 測試
- 文件或 instruction 變更：至少做結構與內容檢查