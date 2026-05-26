# 個人財務觀測系統 — AI 工作指引 (CLAUDE.md)

> 本文件是給所有 AI 助手（Claude、Copilot、Cursor 等）的統一專案上下文。
> 開始任何任務前請先完整閱讀本文件。

---

## 一、專案目的

個人財務管理 SPA，用於追蹤投資組合損益、資產淨值、現金流與財務目標。
分三個 Phase 迭代：

| Phase | 核心功能 | 狀態 |
|---|---|---|
| Phase 1 | 損益追蹤、持倉管理、資產快照 | 開發中 |
| Phase 2 | 歷史 K 線爬取、回測引擎 | 待開始 |
| Phase 3 | Fugle 即時報價、美股 Polygon.io | 待開始 |

---

## 二、技術棧（版本鎖定）

| 層級 | 技術 | 版本 |
|---|---|---|
| Frontend | Vue 3 + Vite + TypeScript | Vue 3.5 / Vite 6 / TS 5.5 |
| State | Pinia | 2.x |
| HTTP Client | axios + openapi-typescript-codegen | latest |
| Charts | Apache ECharts + vue-echarts | 5.x |
| CSS | UnoCSS (Tailwind-compatible) | latest |
| Backend | Go + Gin | Go 1.23 / Gin 1.10 |
| SQL Generator | sqlc | 1.27 |
| Migrations | golang-migrate | 4.x |
| Logging | Go slog (標準庫) | - |
| Database | PostgreSQL | 16 |
| Dev Infra | Docker Compose | - |

---

## 三、目錄結構（已規劃，部分尚未建立）

```
Personal_Finance_Manager/
├── CLAUDE.md                       # 本文件
├── docker-compose.yml              # 本地開發環境
├── .env.example                    # 環境變數範本
│
├── backend/                        # Go 後端
│   ├── cmd/
│   │   └── server/
│   │       └── main.go             # 程式進入點
│   ├── internal/
│   │   ├── api/                    # HTTP handlers (Gin)
│   │   │   ├── assets.go
│   │   │   ├── trades.go
│   │   │   ├── portfolio.go
│   │   │   ├── cashflow.go
│   │   │   ├── goals.go
│   │   │   └── backtest.go
│   │   ├── domain/                 # 核心業務邏輯（不依賴任何框架）
│   │   │   ├── pnl.go              # 損益計算
│   │   │   ├── backtest.go         # 回測引擎
│   │   │   └── strategy/           # 策略實作
│   │   │       ├── interface.go    # Strategy interface
│   │   │       ├── ma_cross.go     # MA 交叉
│   │   │       └── rsi.go          # RSI 策略
│   │   ├── provider/               # 外部資料來源
│   │   │   ├── interface.go        # PriceProvider interface
│   │   │   ├── twse.go             # 台股歷史 TWSE
│   │   │   ├── finmind.go          # FinMind API
│   │   │   └── fugle.go            # Fugle 即時 (Phase 3)
│   │   └── db/
│   │       ├── migrations/         # golang-migrate SQL 檔案
│   │       │   ├── 000001_init_schema.up.sql
│   │       │   └── 000001_init_schema.down.sql
│   │       └── queries/            # sqlc SQL 查詢
│   │           ├── assets.sql
│   │           ├── trades.sql
│   │           ├── portfolio.sql
│   │           └── price_history.sql
│   ├── sqlc.yaml                   # sqlc 設定
│   ├── go.mod
│   └── go.sum
│
├── frontend/                       # Vue 3 前端
│   ├── src/
│   │   ├── main.ts
│   │   ├── App.vue
│   │   ├── router/
│   │   │   └── index.ts
│   │   ├── stores/                 # Pinia stores
│   │   │   ├── portfolio.ts
│   │   │   ├── assets.ts
│   │   │   └── cashflow.ts
│   │   ├── composables/            # 可複用邏輯
│   │   │   ├── usePortfolio.ts
│   │   │   └── useChartOptions.ts
│   │   ├── api/                    # API client (axios)
│   │   │   ├── client.ts           # axios instance + interceptors
│   │   │   └── types.ts            # 後端對應 TypeScript 型別
│   │   ├── views/                  # 路由頁面
│   │   │   ├── Dashboard.vue
│   │   │   ├── Portfolio.vue
│   │   │   ├── Trades.vue
│   │   │   ├── Cashflow.vue
│   │   │   └── Backtest.vue
│   │   └── components/             # 可複用元件
│   │       ├── charts/
│   │       ├── forms/
│   │       └── common/
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
└── docs/
    └── SPEC.md                     # 原始規格文件
```

---

## 四、核心業務邏輯（必須正確理解）

### 4.1 成本計算法

**加權平均法 (AVG)** — 預設，與台灣券商對帳單一致：
```
新平均成本 = (原持股 × 原均成本 + 買入股數 × 買入價) / (原持股 + 買入股數)
已實現損益 = (賣出價 - 均成本) × 賣出股數 - 手續費 - 交易稅
```

**台灣市場費用：**
- 手續費：0.1425%（買賣各收，券商折扣不同）
- 交易稅：賣出時 0.3%（ETF 為 0.1%，期貨/選擇權不同）

### 4.2 損益計算注意事項
- `portfolios` table 是由 `trades` 計算的**彙整快照**，不是 source of truth
- Source of truth 永遠是 `trades` table
- 賣出後如持股歸零，`portfolios` 中的 `quantity` 應設為 0，**不要刪除紀錄**（保留歷史）
- 已實現損益累加於 `portfolios.realized_pnl`

### 4.3 資料來源優先順序
```
即時價格：Fugle WebSocket > Fugle REST > 手動輸入
歷史 K 線：本地 price_history > TWSE API > FinMind API
```

---

## 五、API 設計慣例

### RESTful 端點命名
```
GET    /api/v1/trades          # 列表（支援分頁 ?page=1&limit=20）
POST   /api/v1/trades          # 新增
GET    /api/v1/trades/:id      # 單筆
PUT    /api/v1/trades/:id      # 完整更新
PATCH  /api/v1/trades/:id      # 部分更新
DELETE /api/v1/trades/:id      # 刪除

# 聚合計算用獨立端點
GET    /api/v1/portfolio/summary        # 持倉彙總
GET    /api/v1/portfolio/pnl            # 損益報表
GET    /api/v1/portfolio/twr            # 時間加權報酬
```

### 統一 Response 格式
```json
// 成功
{ "data": <payload>, "meta": { "total": 100, "page": 1, "limit": 20 } }

// 錯誤
{ "error": { "code": "TRADE_NOT_FOUND", "message": "交易紀錄不存在" } }
```

### HTTP 狀態碼
- `200 OK` — 查詢成功
- `201 Created` — 新增成功
- `204 No Content` — 刪除成功
- `400 Bad Request` — 請求格式錯誤（含業務邏輯驗證）
- `404 Not Found` — 資源不存在
- `500 Internal Server Error` — 伺服器錯誤（不要洩漏堆疊追蹤）

---

## 六、Go 開發慣例

### 錯誤處理
```go
// ✅ 使用 %w 包裝錯誤，保留 stack
if err != nil {
    return fmt.Errorf("db.GetTrade: %w", err)
}

// ❌ 不要用 errors.New 包裝已有 context 的錯誤
return errors.New("failed to get trade: " + err.Error())
```

### Context 傳遞
```go
// ✅ 所有 DB 操作、外部 HTTP 呼叫必須傳 ctx
func (s *TradeService) GetByID(ctx context.Context, id int64) (*Trade, error)

// ❌ 不要在 struct 中儲存 context
type TradeService struct { ctx context.Context } // 絕對禁止
```

### 日誌
```go
// 使用 slog，structured logging
slog.InfoContext(ctx, "trade created", "trade_id", trade.ID, "symbol", trade.Symbol)
slog.ErrorContext(ctx, "db query failed", "err", err, "query", "GetTrade")
```

### Handler 結構
```go
func (h *Handler) CreateTrade(c *gin.Context) {
    var req CreateTradeRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, errorResponse(err))
        return
    }
    // 呼叫 service layer，不要在 handler 寫業務邏輯
    trade, err := h.service.Create(c.Request.Context(), req)
    if err != nil {
        handleServiceError(c, err)
        return
    }
    c.JSON(http.StatusCreated, gin.H{"data": trade})
}
```

### 依賴注入
```go
// 透過 interface 注入，方便測試 mock
type PriceProvider interface {
    GetHistory(ctx context.Context, symbol string, from, to time.Time) ([]OHLCV, error)
}
```

---

## 七、Vue 3 開發慣例

### 元件結構
```vue
<script setup lang="ts">
// 1. imports
// 2. props/emits
// 3. stores/composables
// 4. reactive state
// 5. computed
// 6. lifecycle hooks
// 7. methods/handlers
</script>

<template>
  <!-- 單一根元素或 Fragment -->
</template>
```

### 型別安全
```typescript
// ✅ 從後端 API 對應的型別統一從 api/types.ts import
import type { Trade, Portfolio } from '@/api/types'

// ❌ 不要在元件中隨手定義 any
const data: any = await fetchSomething()
```

### Pinia Store 結構
```typescript
// stores/portfolio.ts
export const usePortfolioStore = defineStore('portfolio', () => {
  // state
  const holdings = ref<Portfolio[]>([])
  const loading = ref(false)

  // getters (computed)
  const totalValue = computed(() => ...)

  // actions
  async function fetchHoldings() { ... }

  return { holdings, loading, totalValue, fetchHoldings }
})
```

---

## 八、PostgreSQL 慣例

### 命名規則
- Table：複數小寫 snake_case（`trades`, `price_history`）
- Column：單數小寫 snake_case（`trade_date`, `avg_cost`）
- Index：`idx_{table}_{column(s)}`（`idx_trades_symbol_date`）
- Constraint：`{table}_{column}_key` 或 `{table}_{column}_fk`

### 必守規則
- 時間戳記一律用 `TIMESTAMPTZ`，**絕對不用 `TIMESTAMP`**
- PK 一律用 `BIGSERIAL`
- 金額用 `NUMERIC(15,2)`，價格用 `NUMERIC(12,4)` 或 `NUMERIC(15,4)`
- `(symbol, market, date)` 組合必須有 UNIQUE INDEX（price_history）
- Migration 檔案命名：`{6位數序號}_{動詞}_{描述}.up.sql` / `.down.sql`

### sqlc 查詢檔案慣例
```sql
-- name: CreateTrade :one
-- name: GetTradeByID :one
-- name: ListTradesBySymbol :many
-- name: UpdatePortfolioAvgCost :exec
```

---

## 九、常用指令

```bash
# 後端開發
cd backend
go run cmd/server/main.go          # 啟動開發伺服器
go test ./...                       # 執行所有測試
go test ./internal/domain/... -v   # 執行 domain 測試（詳細）
sqlc generate                       # 從 SQL 產生 Go code

# 資料庫 Migration
migrate -path internal/db/migrations \
        -database "postgres://..." \
        up                          # 套用 migration
migrate ... down 1                  # 回滾一步

# 前端開發
cd frontend
npm run dev                         # 開發伺服器 (HMR)
npm run build                       # 生產建置
npm run type-check                  # TypeScript 型別檢查

# 本地環境
docker compose up -d postgres       # 只啟動 DB
docker compose up -d                # 全部啟動
docker compose logs -f backend      # 看後端 log
```

---

## 十、禁止事項

1. **禁止在 handler 層寫業務邏輯**，請放進 `domain/`
2. **禁止在 domain 層 import gin**，domain 必須與框架無關
3. **禁止直接在 provider 裡寫業務邏輯**，provider 只負責取資料
4. **禁止回傳原始 DB error 給前端**，一律包裝成業務錯誤碼
5. **禁止用 `SELECT *`**，sqlc 查詢必須明確列出欄位
6. **禁止在 Vue 元件中直接呼叫 axios**，必須透過 store 或 composable
7. **禁止在 git 中提交真實 API key**，一律用 `.env` + `.gitignore`
