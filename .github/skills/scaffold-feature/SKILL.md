---
name: scaffold-feature
description: >
  Scaffold a complete full-stack feature from scratch: DB migration → sqlc query →
  Go handler + domain service → Pinia store → Vue 3 page + components + route.
  Use when: adding a new resource/endpoint, implementing a new page, building a
  vertical slice end-to-end, new CRUD feature, new API resource.
argument-hint: "Describe the feature (e.g. 'add cashflow CRUD with category filter')"
---

# scaffold-feature — 全端功能鷹架

這個 Skill 引導你從零建立一個完整的 Full-Stack 功能垂直切片。

## 何時使用

- 新增一個資源（asset, trade, goal, cashflow...）的完整 CRUD
- 需要同時動到 DB + API + 前端三層的功能
- 新增一個獨立頁面

## 步驟流程

### Step 1 — 確認需求
先回答這四個問題：
1. **資源名稱**是什麼？（複數小寫，如 `cashflows`）
2. **DB 是否需要新 table 或新欄位**？
3. **API 需要哪些端點**？（LIST / GET / POST / PUT / DELETE）
4. **前端頁面需要**：列表？表單？圖表？

### Step 2 — DB Migration
參考 [Migration 規範](./references/db-migration.md)
```bash
# 確認目前最大序號
ls backend/internal/db/migrations/ | sort | tail -5

# 建立新 migration（up + down）
touch backend/internal/db/migrations/{序號}_{描述}.up.sql
touch backend/internal/db/migrations/{序號}_{描述}.down.sql
```

### Step 3 — sqlc 查詢
在 `backend/internal/db/queries/{resource}.sql` 加入查詢，
然後產生 Go code：
```bash
cd backend && sqlc generate
```

### Step 4 — Domain 層
在 `backend/internal/domain/` 建立：
- `{resource}.go` — 業務邏輯 + Params/Result struct + 自訂錯誤
- `{resource}_test.go` — table-driven tests

### Step 5 — Handler 層
在 `backend/internal/api/` 建立或更新 `{resource}.go`，
然後在 router 中注冊路由。

### Step 6 — TypeScript 型別
在 `frontend/src/api/types.ts` 新增對應 interface。
後端 NUMERIC → TypeScript `string`，避免精度損失。

### Step 7 — Pinia Store
在 `frontend/src/stores/{resource}.ts` 建立 Setup Store。
必須包含 `loading`, `error` 狀態與對應 actions。

### Step 8 — Vue 頁面 + 元件
在 `frontend/src/views/` 建立頁面。
必要子元件放 `frontend/src/components/{resource}/`。

### Step 9 — 路由
在 `frontend/src/router/index.ts` 新增 lazy-loaded 路由。

## 驗收條件

- [ ] `go test ./...` 全過
- [ ] `npm run type-check` 無錯誤
- [ ] API 端點回傳符合 `{"data": ..., "meta": ...}` 格式
- [ ] 前端有 loading / error / empty 三種狀態
- [ ] Migration 可以 up 後再 down 再 up（冪等）

## 參考資源

- [DB Migration 規範](./references/db-migration.md)
- [Go Handler 模板](./references/go-handler-template.md)
- [Vue Store 模板](./references/vue-store-template.md)
