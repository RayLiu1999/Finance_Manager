這份「個人財務觀測系統」的技術架構與設計文件已為您轉換為排版清晰、易於閱讀的 Markdown 格式：

---

# 個人財務觀測系統

## 技術架構 · 資料庫 Schema · 開發路線圖

Vue 3 · C# .NET 10 · PostgreSQL 18 

---

## 1. 技術選型總覽

| 層級 | 技術 | 說明 |
| --- | --- | --- |
| **前端** | Vue 3 + Vite + TypeScript | SPA，ECharts 做圖表（內建 K 線圖） 

 |
| **後端** | C# .NET 10 (ASP.NET Core Minimal API) | Clean Architecture + DDD + CQRS + MediatR 

 |
| **資料庫** | PostgreSQL 18 | 主要資料儲存，含歷史 K 線 

 |
| **即時報價 (Phase 3)** | Fugle WebSocket | 未實現損益用 

 |
| **歷史資料** | TWSE + FinMind API | 爬取後存本地，回測用 

 |

> **架構特點：**
> * C# Clean Architecture（Domain / Application / Infrastructure / API）四層嚴格單向依賴，Domain 層零 NuGet 依賴。
> * `IPriceProvider` interface 讓台股 / 美股 / 加密貨幣資料來源可獨立替換，Domain 層邏輯完全不用改。
> 
> 

---

## 2. C# 後端專案結構（Clean Architecture）

```text
PFM.sln
├── src/
│   ├── PFM.Domain/                    # 零 NuGet 依賴，純業務模型
│   │   ├── Aggregates/                # Aggregate Roots
│   │   │   ├── Trade/
│   │   │   │   ├── Trade.cs           # Aggregate Root（工廠方法 + 行為方法）
│   │   │   │   ├── TradeId.cs         # Strongly-Typed ID
│   │   │   │   └── Events/
│   │   │   │       └── TradePlacedDomainEvent.cs
│   │   │   └── Portfolio/
│   │   │       └── Portfolio.cs
│   │   ├── ValueObjects/              # 不可變值物件
│   │   │   ├── Money.cs
│   │   │   ├── StockSymbol.cs
│   │   │   └── Quantity.cs
│   │   ├── Repositories/              # Repository interfaces（Ports）
│   │   │   ├── ITradeRepository.cs
│   │   │   └── IUnitOfWork.cs
│   │   └── Common/
│   │       ├── AggregateRoot.cs
│   │       ├── Entity.cs
│   │       └── IDomainEvent.cs
│   │
│   ├── PFM.Application/               # Use Cases，依賴 Domain interfaces
│   │   ├── Trades/
│   │   │   ├── Commands/PlaceTrade/
│   │   │   └── Queries/GetTrades/
│   │   ├── Portfolio/
│   │   ├── Backtest/
│   │   ├── Common/
│   │   │   ├── Behaviors/             # MediatR Pipeline（AOP）
│   │   │   └── Result.cs              # Result<T> pattern
│   │   └── Abstractions/
│   │       └── IPriceProvider.cs      # Port interface
│   │
│   ├── PFM.Infrastructure/            # Adapters，實作 Application interfaces
│   │   ├── Persistence/
│   │   │   ├── PfmDbContext.cs        # EF Core 10 DbContext
│   │   │   ├── Configurations/        # IEntityTypeConfiguration<T>
│   │   │   ├── Repositories/          # 實作 + Scrutor Decorator
│   │   │   └── Migrations/            # EF Core migrations
│   │   └── Providers/
│   │       ├── TwseProvider.cs        # 台股歷史 K 線
│   │       ├── FinMindProvider.cs     # FinMind API
│   │       └── FugleProvider.cs       # 即時報價（Phase 3）
│   │
│   └── PFM.API/                       # ASP.NET Core Minimal API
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
└── frontend/                          # Vue 3 前端
```

* `IPriceProvider` interface 定義於 `PFM.Application/Abstractions/`，未來加美股（Polygon.io）只需新增一個 Infrastructure Provider，domain 層邏輯完全不用改。



---

## 3. PostgreSQL Schema

### 3.1 `assets` — 資產總覽快照

每個月底手動或自動記錄一次，用於畫淨資產趨勢曲線 。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGSERIAL PK |  |
| `snapshot_date` | DATE NOT NULL | 快照日期，通常為月底 

 |
| `category` | VARCHAR(50)

 | stock / cash / real_estate / crypto / other 

 |
| `name` | VARCHAR(100) | 資產名稱，如「玉山銀行帳戶」 

 |
| `amount` | NUMERIC(15,2) | 當時金額（台幣） 

 |
| `currency` | VARCHAR(10) | TWD / USD / USDT 

 |
| `fx_rate` | NUMERIC(10,4) | 換算台幣匯率 

 |
| `note` | TEXT | 備註 

 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() 

 |

### 3.2 `trades` — 每筆交易紀錄

這是最核心的 table，損益計算和回測驗證都依賴這裡的資料 。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGSERIAL PK |  |
| `symbol` | VARCHAR(20) NOT NULL | 股票代號，如 2330、AAPL 

 |
| `market` | VARCHAR(10) | TW / US / CRYPTO 

 |
| `trade_date` | DATE NOT NULL | 交易日期 

 |
| `trade_type` | VARCHAR(10) | BUY / SELL 

 |
| `quantity` | NUMERIC(15,4) | 股數（支援零股） 

 |
| `price` | NUMERIC(15,4) | 成交價 

 |
| `fee` | NUMERIC(10,2) | 手續費 

 |
| `tax` | NUMERIC(10,2) | 交易稅（台股賣出 0.3%） 

 |
| `total_amount` | NUMERIC(15,2) | 含費用總金額 

 |
| `cost_method` | VARCHAR(10) | FIFO / AVG，預設 AVG 

 |
| `note` | TEXT | 備註 

 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() 

 |

> 
> **說明：** 台股賣出稅率固定 0.3%，ETF 為 0.1%，可用 `note` 欄位區分或之後加 `symbol_type` 欄位 。成本計算建議預設加權平均（AVG），與多數台灣券商對帳單一致 。
> 
> 

### 3.3 `price_history` — 歷史 K 線

從 TWSE / FinMind 爬下來存這裡，回測引擎查這個 table，不打外部 API 。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGSERIAL PK |  |
| `symbol` | VARCHAR(20) NOT NULL | 股票代號 

 |
| `market` | VARCHAR(10) | TW / US 

 |
| `date` | DATE NOT NULL | 交易日 

 |
| `open` | NUMERIC(12,4) | 開盤價 

 |
| `high` | NUMERIC(12,4) | 最高價 

 |
| `low` | NUMERIC(12,4) | 最低價 

 |
| `close` | NUMERIC(12,4) | 收盤價（還原權值） 

 |
| `volume` | BIGINT | 成交量 

 |
| `adj_close` | NUMERIC(12,4) | 除權息調整後收盤價 

 |
| `source` | VARCHAR(20)

 | twse / finmind / polygon 

 |

> 
> **說明：** 需在 `(symbol, market, date)` 建立 **UNIQUE INDEX** 避免重複爬入 。`adj_close` 是回測的基準，務必用還原權值的資料，否則回測結果會失真 。
> 
> 

### 3.4 `portfolios` — 投資組合持倉

由 `trades` 自動計算彙整，記錄「現在持有多少」，搭配即時報價算未實現損益 。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGSERIAL PK |  |
| `symbol` | VARCHAR(20) NOT NULL | 股票代號 

 |
| `market` | VARCHAR(10) | TW / US / CRYPTO 

 |
| `quantity` | NUMERIC(15,4) | 現持股數 

 |
| `avg_cost` | NUMERIC(15,4) | 平均成本（加權平均） 

 |
| `total_cost` | NUMERIC(15,2) | 總成本 

 |
| `realized_pnl` | NUMERIC(15,2) | 已實現損益 

 |
| `last_price` | NUMERIC(15,4) | 最後更新價格 

 |
| `updated_at` | TIMESTAMPTZ | 最後更新時間 

 |

### 3.5 `cashflows` — 現金流

記錄每筆收支，不是交易用途，是個人日常現金流（薪資、帳單、生活費等） 。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGSERIAL PK |  |
| `flow_date` | DATE NOT NULL | 日期 

 |
| `category` | VARCHAR(50)

 | income / housing / food / transport / invest / other 

 |
| `sub_category` | VARCHAR(50) | 細項，如「薪資」「電費」 

 |
| `amount` | NUMERIC(12,2) | 正數為收入，負數為支出 

 |
| `currency` | VARCHAR(10) | TWD / USD 

 |
| `note` | TEXT | 備註 

 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() 

 |

### 3.6 `goals` — 財務目標

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | BIGSERIAL PK |  |
| `name` | VARCHAR(100) | 目標名稱，如「買房頭期款」 

 |
| `target_amount` | NUMERIC(15,2) | 目標金額 

 |
| `current_amount` | NUMERIC(15,2) | 目前累積金額 

 |
| `deadline` | DATE | 目標日期 

 |
| `priority` | INT | 優先順序 1-5 

 |
| `status` | VARCHAR(20)

 | active / completed / paused 

 |
| `created_at` | TIMESTAMPTZ | DEFAULT now() 

 |

---

## 4. 損益計算邏輯

### 4.1 加權平均成本法（AVG）

每次買入更新平均成本：


$$\text{新平均成本} = \frac{\text{原持股} \times \text{原平均成本} + \text{買入股數} \times \text{買入價}}{\text{原持股} + \text{買入股數}}$$



每次賣出計算已實現損益：


$$\text{已實現損益} = (\text{賣出價} - \text{平均成本}) \times \text{賣出股數} - \text{手續費} - \text{交易稅}$$



### 4.2 時間加權報酬率（TWR）

TWR 是衡量投資組合真實績效的正確方式，排除現金流入流出的影響 。


$$\text{子期間報酬 } (r_n) = \frac{\text{期末價值}}{\text{期初價值} + \text{本期現金流入}} - 1$$



$$\text{TWR} = (1 + r_1) \times (1 + r_2) \times \dots \times (1 + r_n) - 1$$



> 
> **提示：** 第一版可先用簡單報酬率（$\frac{\text{現值} - \text{總成本}}{\text{總成本}}$），TWR 可在 Phase 2 加入 。
> 
> 

---

## 5. 開發路線圖

### Phase 1 · 損益追蹤

* 建立 PostgreSQL schema（`trades`, `portfolios`, `assets`, `cashflows`, `goals`） 


* Go 後端 REST API：新增 / 查詢交易、資產快照 


* 損益計算邏輯：加權平均成本、已實現損益 


* Vue 前端：儀表板、持倉列表、新增交易表單 


* 手動輸入當日收盤價（暫不接即時 API） 



### Phase 2 · 歷史資料 + 回測引擎

* 爬取 TWSE + FinMind 歷史 K 線存入 `price_history` 


* Go 回測引擎：給定策略 + 時間範圍 $\rightarrow$ 輸出績效報告 


* 內建策略：MA 交叉、RSI、布林通道 


* 前端回測頁面：選股票 / 策略 / 時間範圍，顯示報酬曲線 



### Phase 3 · 即時報價 + 美股

* 接 Fugle WebSocket，計算台股未實現損益 


* 加入 Polygon.io provider，支援美股 


* 資產配置圓餅圖動態更新 


* 策略回測擴充美股市場 



---

## 6. 資料來源整理

| 來源 | 用途 | 免費方案 | 備註 |
| --- | --- | --- | --- |
| **TWSE 公開 API** | 台股歷史 K 線 | 完全免費 | 不需註冊，格式較舊 

 |
| **FinMind** | 財報 / 籌碼 / 除權息 | 每日有限額 | 付費方案便宜，推薦 

 |
| **Fugle API** | 台股即時報價 | 免費有 rate limit | Phase 3 使用 

 |
| **Polygon.io** | 美股歷史 + 即時 | 延遲 15 分鐘免費 | Phase 3 使用 

 |
| **Binance API** | 加密貨幣歷史 K 線 | 完全免費 | 未來擴充 

 |

> 
> **運行機制：** 所有外部資料爬取後存進本地 `price_history` table，回測引擎查本地資料庫，不依賴外部服務，穩定且快速 。
> 
>