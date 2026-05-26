# GitHub Copilot 工作空間指引

## 專案：個人財務觀測系統（Vue 3 + Go + PostgreSQL）

---

## 技術棧快覽

- **Frontend**: Vue 3.5 `<script setup lang="ts">` / Pinia / Vue Router / ECharts / UnoCSS
- **Backend**: Go 1.23 / Gin 1.10 / sqlc / golang-migrate / slog
- **Database**: PostgreSQL 16 / BIGSERIAL PK / TIMESTAMPTZ / NUMERIC 金額

---

## Go 後端規則

### 強制模式
- Handler 只做 binding/validation → 呼叫 service → 回傳 response，**業務邏輯放 domain/**
- 所有 DB 操作和外部呼叫必須接收並傳遞 `context.Context` 作為第一個參數
- 錯誤使用 `fmt.Errorf("操作說明: %w", err)` 包裝，**不要用 `errors.New` 重新包裝**
- 外部依賴（DB、Provider）透過 interface 注入，struct 只儲存 interface
- 日誌用 `slog.InfoContext(ctx, "message", "key", val)` structured logging
- **絕對禁止** domain 層 import gin 或任何 HTTP 框架

### Handler 標準模板
```go
func (h *Handler) CreateTrade(c *gin.Context) {
    var req CreateTradeRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"code": "INVALID_REQUEST", "message": err.Error()}})
        return
    }
    result, err := h.service.Create(c.Request.Context(), req)
    if err != nil {
        handleServiceError(c, err)
        return
    }
    c.JSON(http.StatusCreated, gin.H{"data": result})
}
```

### Response 格式
```go
// 成功列表
gin.H{"data": items, "meta": gin.H{"total": total, "page": page, "limit": limit}}
// 成功單筆
gin.H{"data": item}
// 錯誤
gin.H{"error": gin.H{"code": "ERROR_CODE", "message": "human readable"}}
```

---

## Vue 3 前端規則

### 強制模式
- 一律用 `<script setup lang="ts">`，**禁用 Options API**
- 型別從 `@/api/types.ts` import，**不得隨手定義 `any`**
- 所有 API 呼叫透過 Pinia store 的 action，**不得在元件中直接呼叫 axios**
- Composable 命名：`use` 開頭，放在 `src/composables/`
- 非同步操作必須有 loading/error 狀態處理

### 元件結構順序
```vue
<script setup lang="ts">
// imports → props/emits → stores → reactive state → computed → lifecycle → methods
</script>
<template>...</template>
```

### ECharts 使用方式
```typescript
// 使用 vue-echarts 的 <v-chart> 元件
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
// 按需引入需要的圖表類型
```

---

## PostgreSQL / sqlc 規則

- 時間戳記：一律 `TIMESTAMPTZ`，**禁用 `TIMESTAMP`**
- 金額：`NUMERIC(15,2)`；價格：`NUMERIC(15,4)`
- Migration 命名：`000001_init_schema.up.sql` / `.down.sql`（6位數序號）
- sqlc 查詢：明確列出所有欄位，**禁用 `SELECT *`**
- Index 命名：`idx_{table}_{columns}`

---

## 目錄速查

```
backend/
  cmd/server/main.go          # 進入點
  internal/api/               # Gin handlers
  internal/domain/            # 業務邏輯（純Go，無框架依賴）
  internal/provider/          # 外部資料來源（interface）
  internal/db/migrations/     # golang-migrate SQL
  internal/db/queries/        # sqlc SQL

frontend/src/
  api/types.ts                # 後端對應型別
  api/client.ts               # axios instance
  stores/                     # Pinia stores
  composables/                # 可複用邏輯
  views/                      # 路由頁面
  components/                 # 可複用元件
```

---

## 財務領域知識

- **台股手續費**：0.1425%（買賣各收），**台股賣出稅**：0.3%（ETF 0.1%）
- **成本計算**：預設加權平均法（AVG），trades 是 source of truth
- **portfolios table**：由 trades 計算的彙整快照，持股歸零時 quantity=0 但**保留記錄**
- **price_history**：回測引擎只查本地 DB，不打外部 API
- `adj_close`（還原權值收盤價）是回測的基準，必須使用

---

## 安全性要求

- API key 一律從環境變數讀取，**禁止 hardcode**
- DB 連線字串從 `.env` 讀取，`.env` 已加入 `.gitignore`
- SQL 使用 sqlc 參數化查詢，**禁止字串拼接 SQL**
- 錯誤回傳不得包含 stack trace 或 DB 內部資訊
