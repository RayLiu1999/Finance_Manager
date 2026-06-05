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
| Frontend | Vue 3 + Vite + TypeScript | Vue 3.5 / Vite 6 / TS 5.8 |
| State | Pinia | 2.x |
| HTTP Client | axios + openapi-typescript-codegen | latest |
| Charts | Apache ECharts + vue-echarts | 5.x |
| CSS | UnoCSS (Tailwind-compatible) | latest |
| Backend | **C# + ASP.NET Core Minimal API** | **.NET 10** |
| Architecture | **Clean Architecture + DDD + CQRS** | - |
| Mediator / AOP | **MediatR** Pipeline Behaviors | 12.x |
| ORM | **Entity Framework Core** + Npgsql | EF Core 10 |
| DI Decorator | **Scrutor** | latest |
| Validation | **FluentValidation** | 11.x |
| Resilience | **Polly** | 8.x |
| Logging | **Serilog** | latest |
| Database | PostgreSQL | 17 |
| Dev Infra | Docker Compose | - |

---

## 三、後端架構總覽（Clean Architecture）

```
外層只能依賴內層，Domain 層零 NuGet 依賴

API (Presentation)
  └── Application (Use Cases / CQRS)
        └── Domain (Entities / Value Objects / DomainEvents)
Infrastructure (EF Core / HTTP Providers)
  └── implements Application interfaces
```

### 解決方案結構

```
backend/                               # C# .NET 後端根目錄
├── PFM.slnx
├── src/
│   ├── PFM.Domain/                    # 零依賴，純業務模型
│   │   ├── Aggregates/                # Aggregate Roots
│   │   │   ├── Trade/
│   │   │   │   ├── Trade.cs           # Aggregate Root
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
│   │       ├── AggregateRoot.cs       # 基底類別
│   │       ├── Entity.cs
│   │       └── IDomainEvent.cs
│   │
│   ├── PFM.Application/               # Use Cases，依賴 Domain interfaces
│   │   ├── Trades/
│   │   │   ├── Commands/
│   │   │   │   └── PlaceTrade/
│   │   │   │       ├── PlaceTradeCommand.cs
│   │   │   │       ├── PlaceTradeCommandHandler.cs
│   │   │   │       └── PlaceTradeCommandValidator.cs
│   │   │   └── Queries/
│   │   │       └── GetTrades/
│   │   │           ├── GetTradesQuery.cs
│   │   │           └── GetTradesQueryHandler.cs
│   │   ├── Portfolio/
│   │   ├── Backtest/
│   │   ├── Common/
│   │   │   ├── Behaviors/             # MediatR Pipeline (AOP)
│   │   │   │   ├── LoggingBehavior.cs
│   │   │   │   ├── ValidationBehavior.cs
│   │   │   │   ├── TransactionBehavior.cs
│   │   │   │   └── PerformanceBehavior.cs
│   │   │   └── Result.cs              # Result<T> pattern
│   │   └── Abstractions/
│   │       └── IPriceProvider.cs      # Port interface
│   │
│   ├── PFM.Infrastructure/            # Adapters，實作 Application interfaces
│   │   ├── Persistence/
│   │   │   ├── PfmDbContext.cs        # EF Core DbContext
│   │   │   ├── Configurations/        # IEntityTypeConfiguration<T>
│   │   │   ├── Repositories/          # ITradeRepository 實作 + Scrutor 裝飾
│   │   │   └── Migrations/            # EF Core migrations
│   │   └── Providers/
│   │       ├── TwseProvider.cs        # 台股歷史 K 線
│   │       ├── FinMindProvider.cs     # FinMind API
│   │       └── FugleProvider.cs       # 即時報價 Phase 3
│   │
│   └── PFM.API/                       # ASP.NET Core Minimal API
│       ├── Endpoints/
│       │   ├── TradesEndpoints.cs
│       │   ├── PortfolioEndpoints.cs
│       │   └── BacktestEndpoints.cs
│       └── Program.cs
│
└── tests/
    ├── PFM.Domain.Tests/
    ├── PFM.Application.Tests/
    └── PFM.Architecture.Tests/        # ArchUnitNET 架構守衛

frontend/                              # Vue 3（不變）
└── src/
    ├── api/types.ts
    ├── stores/
    ├── views/
    └── components/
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

## 六、C# 後端開發慣例

### 層次職責（嚴格遵守）
```
API Endpoint → MediatR.Send() → Pipeline Behaviors → Handler
                                                         ↓
                                              Domain Aggregate
                                                         ↓
                                              Repository (EF Core)
```

### CQRS 標準模板
```csharp
// Command（會改變狀態）
public record PlaceTradeCommand(
    string Symbol, string Market,
    decimal Price, decimal Quantity,
    string TradeType
) : ICommand<TradeDto>;

// Handler
public sealed class PlaceTradeCommandHandler
    : IRequestHandler<PlaceTradeCommand, Result<TradeDto>>
{
    public async Task<Result<TradeDto>> Handle(PlaceTradeCommand cmd, CancellationToken ct)
    {
        // 1. 建立 Domain Aggregate（業務邏輯在這裡）
        var trade = Trade.Place(
            StockSymbol.Create(cmd.Symbol),
            Money.Create(cmd.Price),
            Quantity.Create(cmd.Quantity),
            TradeType.From(cmd.TradeType)
        );
        _repo.Add(trade);
        await _uow.SaveChangesAsync(ct);
        return Result.Success(TradeDto.From(trade));
    }
}
```

### Result Pattern（跨層不用 Exception）
```csharp
// ✅ Application 層回傳 Result<T>
return Result.Success(dto);
return Result.Failure<TradeDto>(TradeErrors.NotFound(id));

// ❌ 不要在業務邏輯裡用 throw 控制流程
throw new NotFoundException("Trade not found");
```

### Domain Aggregate 規則
```csharp
// ✅ 狀態只能透過 Domain Method 改變
public sealed class Trade : AggregateRoot<TradeId>
{
    private Trade() { }  // EF Core 用的私有建構式

    public static Trade Place(StockSymbol symbol, Money price, ...)
    {
        var trade = new Trade { ... };
        trade.RaiseDomainEvent(new TradePlacedEvent(trade.Id));
        return trade;
    }
}

// ❌ 不要讓外部直接設定屬性
trade.Price = 100;  // 禁止
```

### Minimal API Endpoint 結構
```csharp
public static class TradesEndpoints
{
    public static void MapTrades(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/trades").WithTags("Trades");

        g.MapPost("/", async (PlaceTradeCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/trades/{result.Value!.Id}", result.Value)
                : result.Error.ToHttpResult();
        }).WithName("PlaceTrade");
    }
}
```

### 日誌
```csharp
// 使用 Serilog，structured logging
_logger.LogInformation("Trade placed {TradeId} {Symbol}", trade.Id, trade.Symbol);
_logger.LogWarning("Slow query {QueryName} took {ElapsedMs}ms", queryName, elapsed);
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

## 八、PostgreSQL 慣例（EF Core 管理）

### 命名規則（資料庫層）
- Table：複數小寫 snake_case（`trades`, `price_history`）— EF Core `ToTable("trades")` 設定
- Column：單數小寫 snake_case（`trade_date`, `avg_cost`）— EF Core `HasColumnName()` 設定
- Index：`idx_{table}_{column(s)}`（`idx_trades_symbol_date`）
- Constraint：`{table}_{column}_key` 或 `{table}_{column}_fk`

### 必守規則
- 時間戳記一律用 `TIMESTAMPTZ`，**絕對不用 `TIMESTAMP`**（EF Core：`HasColumnType("timestamptz")`）
- PK 一律用 `BIGSERIAL`（EF Core：`UseIdentityAlwaysColumn()`）
- 金額用 `NUMERIC(15,2)`，價格用 `NUMERIC(15,4)`（EF Core：`HasPrecision(15, 2)`）
- `(symbol, market, date)` 組合必須有 UNIQUE INDEX（price_history）
- Migration 用 `dotnet ef migrations add` 產生，**不手寫 SQL**

### EF Core Entity Configuration
```csharp
// PFM.Infrastructure/Persistence/Configurations/TradeConfiguration.cs
public class TradeConfiguration : IEntityTypeConfiguration<Trade>
{
    public void Configure(EntityTypeBuilder<Trade> builder)
    {
        builder.ToTable("trades");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id").UseIdentityAlwaysColumn();
        builder.Property(t => t.Symbol).HasColumnName("symbol").HasMaxLength(20).IsRequired();
        builder.Property(t => t.Price).HasColumnName("price").HasPrecision(15, 4).IsRequired();
        builder.Property(t => t.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz");
        builder.HasIndex(t => new { t.Symbol, t.Market }).HasDatabaseName("idx_trades_symbol_market");
    }
}
```

---

## 九、常用指令

```bash
# 後端開發（.NET）
cd backend/src/PFM.API
dotnet run                          # 啟動開發伺服器
dotnet test                         # 執行所有測試
dotnet test --filter "Category=Unit" # 只跑 Unit Tests

# EF Core Migration（在 backend/src/PFM.API 目錄下執行）
dotnet ef migrations add InitSchema --project ../PFM.Infrastructure --startup-project .
dotnet ef database update           # 套用 migration
dotnet ef migrations remove         # 移除最後一個 migration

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

1. **禁止在 Endpoint 寫業務邏輯**，Endpoint 只呼叫 `sender.Send()`
2. **禁止在 Domain 層 import 任何 NuGet 套件**，Domain 零依賴
3. **禁止在 Handler 直接操作 DbContext**，必須透過 Repository interface
4. **禁止回傳原始 DB exception 給前端**，一律包裝成 Result Error
5. **禁止使用 EF Core lazy loading**，一律 explicit include
6. **禁止在 Vue 元件中直接呼叫 axios**，必須透過 store 或 composable
7. **禁止在 git 中提交真實 API key**，一律用 `.env` + `.gitignore`
8. **禁止 Domain 層 throw Exception 控制流程**，使用 Result Pattern
