# 個人財務觀測系統 — 系統架構書

> **文件版本**：v2.0  
> **對應階段**：Phase 1–3 完整規劃  
> **技術棧**：Vue 3.5 / C# .NET 10 / PostgreSQL 18  
> **相關文件**：[SPEC.md](./SPEC.md)（需求規格）、[../CLAUDE.md](../CLAUDE.md)（AI 工作指引）

---

## 目錄

1. [系統全景圖](#1-系統全景圖)
2. [後端架構](#2-後端架構)
3. [前端架構](#3-前端架構)
4. [資料庫設計](#4-資料庫設計)
5. [核心資料流](#5-核心資料流)
6. [API 設計規範](#6-api-設計規範)
7. [外部整合](#7-外部整合)
8. [安全性設計](#8-安全性設計)
9. [技術決策記錄（ADR）](#9-技術決策記錄adr)
10. [開發環境](#10-開發環境)

---

## 1. 系統全景圖

### 1.1 高階架構

```mermaid
graph TB
    subgraph Client["瀏覽器 (SPA)"]
        UI[Vue 3 + Pinia]
    end

    subgraph Backend[".NET API (ASP.NET Core Minimal API)"]
        EP[Endpoints / MediatR]
        APP[Application / CQRS Handlers]
        DOM[Domain / Aggregates + Value Objects]
        INF[Infrastructure / EF Core + Providers]
    end

    subgraph Storage["資料層"]
        PG[(PostgreSQL 18)]
    end

    subgraph External["外部資料來源"]
        TWSE[TWSE API<br/>台股歷史]
        FM[FinMind API<br/>還原除權息]
        FG[Fugle WebSocket<br/>即時報價 Phase 3]
        POLY[Polygon.io<br/>美股 Phase 3]
    end

    UI -->|REST JSON /api/v1| EP
    EP --> APP --> DOM
    APP --> INF
    INF -->|EF Core| PG
    INF -.->|HttpClient + Polly| TWSE
    INF -.->|HttpClient + Polly| FM
    INF -.->|WebSocket| FG
    INF -.->|HttpClient + Polly| POLY
```

### 1.2 Phase 演進計畫

```mermaid
timeline
    title 功能 Phase 演進
    Phase 1 : 損益追蹤
            : PostgreSQL Schema (EF Core Migration)
            : C# .NET 10 REST API
            : Vue 儀表板
            : 手動輸入報價
    Phase 2 : 歷史資料 + 回測
            : TWSE/FinMind 爬取
            : price_history table
            : 回測引擎 + 策略 (C# IStrategy)
            : 前端回測頁面
    Phase 3 : 即時報價 + 美股
            : Fugle WebSocket
            : Polygon.io
            : 資產配置動態更新
            : 美股回測擴充
```

---

## 2. 後端架構

### 2.1 Clean Architecture 分層（嚴格單向依賴）

```mermaid
graph TD
    API[PFM.API<br/>Minimal API Endpoints<br/>MediatR sender.Send()]
    APP[PFM.Application<br/>CQRS Commands/Queries<br/>MediatR Handlers<br/>FluentValidation<br/>Pipeline Behaviors AOP]
    DOM[PFM.Domain<br/>Aggregates · Value Objects<br/>Domain Events<br/>Repository Interfaces<br/>零 NuGet 依賴]
    INF[PFM.Infrastructure<br/>EF Core DbContext<br/>Repository 實作<br/>Scrutor Decorator<br/>External Providers]
    DB[(PostgreSQL 18)]

    API --> APP
    APP --> DOM
    INF --> DOM
    INF --> APP
    INF --> DB

    style API fill:#dbeafe
    style APP fill:#dcfce7
    style DOM fill:#fef9c3
    style INF fill:#fce7f3
```

**依賴方向不可反轉**：
- `Domain` 不能 import Application / Infrastructure / API
- `Application` 不能 import Infrastructure（只用 Domain interfaces）
- `API Endpoint` 不能寫業務邏輯，只呼叫 `sender.Send()`

### 2.2 解決方案結構

```
PFM.slnx
├── src/
│   ├── PFM.Domain/                    # 零 NuGet 依賴
│   │   ├── Aggregates/
│   │   │   ├── Trade/
│   │   │   │   ├── Trade.cs           # Aggregate Root（工廠方法 + 行為方法）
│   │   │   │   ├── TradeId.cs         # Strongly-Typed ID
│   │   │   │   └── Events/
│   │   │   │       └── TradePlacedDomainEvent.cs
│   │   │   └── Portfolio/
│   │   ├── ValueObjects/
│   │   │   ├── Money.cs
│   │   │   ├── StockSymbol.cs
│   │   │   └── Quantity.cs
│   │   ├── Repositories/
│   │   │   ├── ITradeRepository.cs
│   │   │   └── IUnitOfWork.cs
│   │   └── Common/
│   │       ├── AggregateRoot.cs
│   │       ├── Entity.cs
│   │       └── IDomainEvent.cs
│   │
│   ├── PFM.Application/
│   │   ├── Trades/
│   │   │   ├── Commands/PlaceTrade/
│   │   │   │   ├── PlaceTradeCommand.cs
│   │   │   │   ├── PlaceTradeCommandHandler.cs
│   │   │   │   └── PlaceTradeCommandValidator.cs
│   │   │   └── Queries/GetTrades/
│   │   │       ├── GetTradesQuery.cs
│   │   │       └── GetTradesQueryHandler.cs
│   │   ├── Common/
│   │   │   ├── Behaviors/
│   │   │   │   ├── LoggingBehavior.cs
│   │   │   │   ├── ValidationBehavior.cs
│   │   │   │   ├── TransactionBehavior.cs
│   │   │   │   └── PerformanceBehavior.cs
│   │   │   ├── ICommand.cs
│   │   │   ├── IQuery.cs
│   │   │   └── Result.cs
│   │   └── Abstractions/
│   │       └── IPriceProvider.cs
│   │
│   ├── PFM.Infrastructure/
│   │   ├── Persistence/
│   │   │   ├── PfmDbContext.cs
│   │   │   ├── UnitOfWork.cs
│   │   │   ├── Configurations/        # IEntityTypeConfiguration<T>
│   │   │   ├── Repositories/          # EfCore 實作 + Scrutor Decorator
│   │   │   └── Migrations/            # EF Core migrations
│   │   └── Providers/
│   │       ├── TwseProvider.cs
│   │       ├── FinMindProvider.cs
│   │       └── FugleProvider.cs       # Phase 3
│   │
│   └── PFM.API/
│       ├── Endpoints/
│       │   ├── TradesEndpoints.cs
│       │   ├── PortfolioEndpoints.cs
│       │   └── BacktestEndpoints.cs
│       └── Program.cs
│
├── tests/
│   ├── PFM.Domain.Tests/
│   ├── PFM.Application.Tests/
│   └── PFM.Architecture.Tests/        # ArchUnitNET 架構守衛
│
└── frontend/
```

### 2.3 MediatR Pipeline 執行順序

```
HTTP Request
    ↓ sender.Send(command)
[1] LoggingBehavior        ← 記錄所有 Command/Query
[2] ValidationBehavior     ← 只對 ICommand（FluentValidation）
[3] TransactionBehavior    ← 只對 ICommand（DB transaction）
[4] PerformanceBehavior    ← 超過 500ms 發 Warning
[5] Handler                ← Domain Aggregate + Repository
    ↓
Result<T>
```

### 2.4 DI 組裝圖（Program.cs）

```mermaid
graph LR
    PC["Program.cs"]
    DB["PfmDbContext<br/>(EF Core + Npgsql)"]
    REPO["EfCoreTradeRepository<br/>(ITradeRepository)"]
    CACHED["CachedTradeRepository<br/>(Scrutor Decorator)"]
    UOW["UnitOfWork<br/>(IUnitOfWork)"]
    MED["MediatR<br/>(ISender + IPublisher)"]
    FV["FluentValidation<br/>Validators"]
    EP["Minimal API<br/>Endpoints"]

    PC --> DB
    PC --> REPO
    PC -->|Scrutor Decorate| CACHED
    PC --> UOW
    PC --> MED
    PC --> FV
    MED --> EP
```

---

## 3. 前端架構

### 3.1 資料流向（單向）

```mermaid
graph LR
    BE[Backend API]
    AC[api/client.ts<br/>axios instance]
    ST[Pinia Store<br/>actions]
    CP[Composables<br/>useXxx]
    VW[Views<br/>路由頁面]
    CM[Components<br/>可複用元件]

    BE -->|JSON response| AC
    AC -->|typed response| ST
    ST -->|reactive state| VW
    ST -->|reactive state| CP
    CP -->|computed/methods| CM
    VW --> CM

    style ST fill:#dcfce7
    style AC fill:#dbeafe
```

**禁止**：Component 直接呼叫 `axios`，必須透過 Store action。

### 3.2 目錄結構

```
frontend/src/
├── main.ts                      # 應用程式進入點
├── App.vue                      # 根元件 + 佈局
│
├── router/
│   └── index.ts                 # Vue Router（全 lazy-loaded）
│
├── stores/                      # Pinia（Setup Store 風格）
│   ├── portfolio.ts             # 持倉、未實現損益
│   ├── trades.ts                # 交易記錄 CRUD
│   ├── assets.ts                # 資產快照
│   ├── cashflow.ts              # 現金流
│   └── goals.ts                 # 財務目標
│
├── composables/                 # 可複用邏輯（use 開頭）
│   ├── useFormatters.ts         # 貨幣/百分比/日期格式化
│   ├── usePortfolio.ts          # 持倉計算邏輯
│   └── useChartOptions.ts       # ECharts option 工廠
│
├── api/
│   ├── client.ts                # axios instance + request/response interceptors
│   └── types.ts                 # 後端對應 TypeScript interface（手動維護）
│
├── views/                       # 路由對應頁面（一頁一檔）
│   ├── Dashboard.vue            # 儀表板：資產淨值、損益概覽
│   ├── Portfolio.vue            # 持倉列表 + 未實現損益
│   ├── Trades.vue               # 交易記錄 CRUD
│   ├── Cashflow.vue             # 現金流水帳
│   ├── Assets.vue               # 資產快照趨勢
│   ├── Goals.vue                # 財務目標追蹤
│   └── Backtest.vue             # 回測頁面（Phase 2）
│
└── components/
    ├── charts/                  # ECharts 圖表元件
    │   ├── NetWorthChart.vue    # 資產淨值折線圖
    │   ├── PnLChart.vue         # 損益趨勢圖
    │   ├── AllocationChart.vue  # 資產配置圓餅圖
    │   └── CandlestickChart.vue # K 線圖（Phase 2）
    ├── forms/                   # 表單元件
    │   ├── TradeForm.vue
    │   ├── CashflowForm.vue
    │   └── AssetSnapshotForm.vue
    └── common/                  # 通用 UI 元件
        ├── DataTable.vue
        ├── StatCard.vue
        └── LoadingSpinner.vue
```

### 3.3 元件責任分工

| 層級 | 責任 | 不該做的事 |
|------|------|-----------|
| Views | 組裝元件、觸發資料載入 | 不做業務計算 |
| Stores | 管理伺服器狀態、API 呼叫 | 不做 UI 狀態（modal 開關）|
| Composables | 封裝可複用邏輯（計算、格式化）| 不做 API 呼叫 |
| Components | 展示資料、觸發 emit | 不直接呼叫 axios |

---

## 4. 資料庫設計

### 4.1 ERD

```mermaid
erDiagram
    TRADES {
        bigserial id PK
        varchar symbol
        varchar market
        date trade_date
        varchar trade_type
        numeric quantity
        numeric price
        numeric fee
        numeric tax
        numeric total_amount
        varchar cost_method
        text note
        timestamptz created_at
    }

    PORTFOLIOS {
        bigserial id PK
        varchar symbol
        varchar market
        numeric quantity
        numeric avg_cost
        numeric total_cost
        numeric realized_pnl
        numeric last_price
        timestamptz updated_at
    }

    ASSETS {
        bigserial id PK
        date snapshot_date
        varchar category
        varchar name
        numeric amount
        varchar currency
        numeric fx_rate
        text note
        timestamptz created_at
    }

    CASHFLOWS {
        bigserial id PK
        date flow_date
        varchar category
        varchar sub_category
        numeric amount
        varchar currency
        text note
        timestamptz created_at
    }

    GOALS {
        bigserial id PK
        varchar name
        numeric target_amount
        numeric current_amount
        date deadline
        int priority
        varchar status
        timestamptz created_at
    }

    PRICE_HISTORY {
        bigserial id PK
        varchar symbol
        varchar market
        date date
        numeric open
        numeric high
        numeric low
        numeric close
        numeric adj_close
        bigint volume
        varchar source
    }

    TRADES ||--o{ PORTFOLIOS : "計算彙整"
    PRICE_HISTORY ||--o{ PORTFOLIOS : "更新 last_price"
```

### 4.2 核心設計決策

| 決策 | 說明 |
|------|------|
| `trades` 是 source of truth | `portfolios` 可隨時從 `trades` 重建，永不刪除 trades |
| `portfolios.quantity = 0` 而非刪除 | 保留歷史記錄，不硬刪除 |
| `NUMERIC` 不用 `FLOAT` | 財務計算精度要求，避免浮點誤差 |
| `TIMESTAMPTZ` 強制 | 系統部署在非台灣時區時不出錯 |
| `adj_close` 獨立欄位 | 回測必用還原除權息價，與 `close` 分開儲存 |

### 4.3 索引策略

```sql
-- trades：最高頻查詢
CREATE INDEX idx_trades_symbol_market ON trades (symbol, market);
CREATE INDEX idx_trades_date          ON trades (trade_date DESC);

-- price_history：回測核心查詢，唯一索引防重複
CREATE UNIQUE INDEX idx_price_history_sym_mkt_date
    ON price_history (symbol, market, date DESC);

-- 時間序列查詢
CREATE INDEX idx_assets_snapshot_date ON assets (snapshot_date DESC);
CREATE INDEX idx_cashflows_date       ON cashflows (flow_date DESC);
CREATE INDEX idx_cashflows_category   ON cashflows (category, flow_date DESC);
```

---

## 5. 核心資料流

### 5.1 新增交易 → 更新持倉

```mermaid
sequenceDiagram
    participant UI as Vue UI
    participant Store as Pinia Store
    participant API as .NET API
    participant Domain as Domain / Handler
    participant DB as PostgreSQL

    UI->>Store: createTrade(req)
    Store->>API: POST /api/v1/trades
    API->>Domain: sender.Send(PlaceTradeCommand)
    Domain->>Domain: FluentValidation
    Domain->>Domain: Trade.Place() + CalcFee() + CalcTax()
    Domain->>DB: INSERT INTO trades RETURNING *
    Domain->>Domain: RaiseDomainEvent(TradePlaced)
    Domain->>DB: UPSERT portfolios（Domain Event Handler）
    Domain-->>API: Result<TradeDto>
    API-->>Store: 201 { data: trade }
    Store-->>UI: Update state, re-render
```

### 5.2 歷史資料同步（Phase 2）

```mermaid
sequenceDiagram
    participant Scheduler as 排程 / API trigger
    participant Sync as SyncService
    participant DB as PostgreSQL
    participant TWSE as TWSE API
    participant FM as FinMind API

    Scheduler->>Sync: SyncSymbol(ctx, "2330", "TW")
    Sync->>DB: GetLastPriceDate("2330", "TW")
    DB-->>Sync: lastDate (or 5 years ago)
    Sync->>TWSE: GetHistory(from=lastDate, to=today)
    TWSE-->>Sync: []OHLCV (無 adj_close)
    Sync->>FM: GetAdjClose(from=lastDate, to=today)
    FM-->>Sync: []AdjPrice
    Sync->>Sync: MergeAndValidate()
    loop 每筆 K 線
        Sync->>DB: UpsertPriceHistory (ON CONFLICT DO UPDATE)
    end
    Sync-->>Scheduler: Done
```

### 5.3 損益計算邏輯

```
加權平均成本（AVG）：

  買入：新均成本 = (舊持倉×舊均成本 + 買入量×買入價) / (舊持倉 + 買入量)

  賣出：已實現損益 = (賣出價 - 均成本) × 賣出量 - 手續費 - 交易稅

台灣費率：
  手續費 = 成交金額 × 0.1425%（買賣各收，四捨五入到元）
  賣出稅 = 成交金額 × 0.3%（ETF 為 0.1%，無條件捨去到元）
```

---

## 6. API 設計規範

### 6.1 端點總表

| Method | Path | 說明 | Phase |
|--------|------|------|-------|
| GET | `/api/v1/trades` | 列表（分頁） | 1 |
| POST | `/api/v1/trades` | 新增交易 | 1 |
| GET | `/api/v1/trades/:id` | 單筆 | 1 |
| PUT | `/api/v1/trades/:id` | 更新 | 1 |
| DELETE | `/api/v1/trades/:id` | 刪除 | 1 |
| GET | `/api/v1/portfolio/summary` | 持倉彙總 | 1 |
| GET | `/api/v1/portfolio/pnl` | 損益報表 | 1 |
| GET | `/api/v1/assets` | 資產快照列表 | 1 |
| POST | `/api/v1/assets` | 新增快照 | 1 |
| GET | `/api/v1/cashflows` | 現金流列表 | 1 |
| POST | `/api/v1/cashflows` | 新增現金流 | 1 |
| GET | `/api/v1/goals` | 目標列表 | 1 |
| POST | `/api/v1/goals` | 新增目標 | 1 |
| PATCH | `/api/v1/goals/:id` | 更新進度 | 1 |
| POST | `/api/v1/prices/sync` | 觸發歷史資料同步 | 2 |
| GET | `/api/v1/prices/:symbol` | 查詢 K 線 | 2 |
| POST | `/api/v1/backtest/run` | 執行回測 | 2 |

### 6.2 統一 Response 格式

```json
// 成功（單筆）
{ "data": { "id": 1, "symbol": "2330", ... } }

// 成功（列表）
{
  "data": [ ... ],
  "meta": { "total": 100, "page": 1, "limit": 20 }
}

// 錯誤
{
  "error": {
    "code": "TRADE_NOT_FOUND",
    "message": "交易紀錄不存在"
  }
}
```

### 6.3 錯誤碼對照

| HTTP | Code | 說明 |
|------|------|------|
| 400 | `INVALID_REQUEST` | JSON binding 失敗 |
| 400 | `INVALID_TRADE` | 業務規則驗證失敗（如數量為負）|
| 400 | `INSUFFICIENT_HOLDING` | 賣出量超過持倉 |
| 404 | `TRADE_NOT_FOUND` | 資源不存在 |
| 500 | `INTERNAL_ERROR` | 伺服器錯誤（不洩漏細節）|

---

## 7. 外部整合

### 7.1 Provider Interface

```csharp
// src/PFM.Application/Abstractions/IPriceProvider.cs
public interface IPriceProvider
{
    Task<IReadOnlyList<PriceBar>> GetHistoryAsync(
        string symbol, string market,
        DateOnly from, DateOnly to,
        CancellationToken ct = default);

    Task<decimal> GetLatestPriceAsync(
        string symbol, string market,
        CancellationToken ct = default);
}
```

新增市場（美股、加密貨幣）只需實作此 interface，Domain 層無需修改。

### 7.2 資料來源對照

| Provider | 市場 | 資料類型 | 限制 | Phase |
|----------|------|----------|------|-------|
| TWSE 公開 API | TW | 歷史 K 線 | 1 req/sec，無 adj_close | 2 |
| FinMind | TW | 歷史 K 線 + 還原除權息 | 免費每日有限額 | 2 |
| Fugle REST | TW | 即時報價 | Rate limit | 3 |
| Fugle WebSocket | TW | 即時訂閱 | 需付費方案 | 3 |
| Polygon.io | US | 歷史 + 即時（延遲 15 分鐘） | 免費方案限制 | 3 |

### 7.3 Rate Limiting 策略

```
TWSE    → 1 req / 1.2s（SemaphoreSlim + Task.Delay 控制）
FinMind → 1 req / 5s（免費方案保守設定）
Fugle   → 依 API 文件
全部透過 Polly 的 RateLimiter Policy 或自訂 SemaphoreSlim 實作
```

---

## 8. 安全性設計

### 8.1 原則

| 面向 | 做法 |
|------|------|
| 密鑰管理 | 全部從環境變數 / Secret Manager 讀取，禁止 hardcode |
| SQL 注入防護 | EF Core 參數化查詢，無字串拼接 SQL |
| 錯誤資訊 | 回傳 business error code（Result Pattern），不洩漏 stack trace 或 DB 詳情 |
| CORS | 開發：允許 localhost:5173；正式：明確白名單 |
| Input Validation | FluentValidation（Application 層）+ Domain Value Object 雙重把關 |

### 8.2 環境變數清單

```bash
# 必填
ConnectionStrings__Default=Host=localhost;Database=finance;Username=...;Password=...
ASPNETCORE_ENVIRONMENT=Development

# Phase 2
FINMIND__ApiKey=xxx

# Phase 3
FUGLE__ApiKey=xxx
POLYGON__ApiKey=xxx
```

---

## 9. 技術決策記錄（ADR）

### ADR-001：選用 Clean Architecture + CQRS 而非 MVC

- **決策**：使用 4 層 Clean Architecture（Domain → Application → Infrastructure → API）搭配 CQRS
- **原因**：財務系統業務邏輯複雜，Domain 層需零依賴才能獨立測試；CQRS 讓讀寫職責清晰
- **取捨**：初期比簡單 MVC 多更多樣板程式，但擴展性顯著更好

### ADR-002：NUMERIC 而非 FLOAT

- **決策**：所有金額、價格、數量欄位使用 `NUMERIC` 型別（EF Core `HasPrecision`）
- **原因**：`FLOAT8` 存在浮點誤差（如 `0.1 + 0.2 != 0.3`），財務計算不可接受
- **取捨**：查詢效能略低於 FLOAT，但精度保證優先

### ADR-003：Portfolio 採快照而非即時計算

- **決策**：`portfolios` table 儲存彙整快照，交易寫入時透過 Domain Event 同步更新
- **原因**：避免每次查詢損益時都需全量掃描 trades
- **取捨**：需要維護快照一致性；`trades` 始終是 source of truth，快照可重建

### ADR-004：前端 NUMERIC 欄位接收為 string

- **決策**：後端 PostgreSQL `NUMERIC` 欄位透過 JSON 傳給前端時使用 string 型別
- **原因**：JavaScript `number` 只有 53 位整數精度，大額金額會失真
- **取捨**：前端計算時需 `Number(str)` 轉換，顯示時也需格式化

### ADR-005：adj_close 獨立儲存

- **決策**：`price_history` 同時存 `close`（原始）與 `adj_close`（還原除權息）
- **原因**：回測必須使用還原價，直接查詢 `close` 會導致結果失真
- **取捨**：需要額外資料來源（FinMind）提供還原價，複雜度增加

### ADR-006：Scrutor Decorator 而非直接修改 Repository

- **決策**：用 Scrutor `Decorate<IRepository, CachedRepository>()` 加上快取
- **原因**：Open/Closed Principle，快取邏輯不污染原始 Repository 實作
- **取捨**：需要了解 Scrutor DI 裝飾機制，初期學習曲線

---

## 10. 開發環境

### 10.1 前置要求

| 工具 | 版本 | 用途 |
|------|------|------|
| .NET SDK | 10.0+ | 後端開發 |
| Node.js | 20+ | 前端開發 |
| Docker Desktop | 最新 | 本地 PostgreSQL |
| EF Core CLI | 10.x | DB Migration（`dotnet ef`）|

### 10.2 本地啟動步驟

```bash
# 1. 複製環境變數設定
cp .env.example .env
# 編輯 .env 填入 ConnectionStrings__Default 等

# 2. 啟動 PostgreSQL
docker compose up -d postgres

# 3. 執行 Migration（EF Core）
cd backend/src/PFM.API
dotnet ef database update \
    --project ../PFM.Infrastructure

# 4. 啟動後端
dotnet run

# 5. 啟動前端（另開終端機）
cd frontend
npm install
npm run dev
```

### 10.3 常用指令速查

```bash
# 後端
dotnet test                                     # 全部測試
dotnet test --filter "Category=Unit"            # Domain 層單元測試
dotnet ef migrations add <Name> \               # 新增 migration
    --project backend/src/PFM.Infrastructure \
    --startup-project backend/src/PFM.API

# 資料庫
dotnet ef database update \                     # 套用全部 migration
    --project backend/src/PFM.Infrastructure \
    --startup-project backend/src/PFM.API
dotnet ef migrations remove                     # 回滚一步

# 前端
npm run dev                                 # 開發伺服器
npm run build                               # 生產建置
npm run type-check                          # TypeScript 型別驗證
```

### 10.4 Docker Compose 服務

```yaml
# docker-compose.yml 預計服務
services:
  postgres:
    image: postgres:17-alpine
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: finance
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - pgdata:/var/lib/postgresql/data
```
