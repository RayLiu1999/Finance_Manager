# GitHub Copilot 工作空間指引

## 專案：個人財務觀測系統（Vue 3 + C# + PostgreSQL）

---

## 技術棧快覽

- **Frontend**: Vue 3.5 `<script setup lang="ts">` / Pinia / Vue Router / ECharts / UnoCSS
- **Backend**: C# .NET 10 / ASP.NET Core Minimal API / Clean Architecture + DDD + CQRS
- **CQRS Mediator**: MediatR 12 + Pipeline Behaviors（AOP）
- **ORM**: Entity Framework Core 10 + Npgsql
- **DI Decorator**: Scrutor / Validation: FluentValidation / Resilience: Polly
- **Logging**: Serilog
- **Database**: PostgreSQL 18 / BIGSERIAL PK / TIMESTAMPTZ / NUMERIC 金額

---

## C# 後端規則

### 強制模式
- Endpoint 只呼叫 `sender.Send(command/query)`，**絕對不寫業務邏輯**
- 業務邏輯在 **Domain Aggregate 的工廠方法/行為方法** 裡
- Application Handler 協調 Domain + Repository，不直接用 DbContext
- 所有跨層錯誤傳遞使用 **`Result<T>` Pattern**，不用 throw/catch 控制流程
- Domain 層**零 NuGet 依賴**，只用 C# 標準庫
- **禁止 EF Core lazy loading**，一律 `.Include()` explicit

### CQRS + MediatR 標準模板
```csharp
// Command 定義（record 不可變）
public record PlaceTradeCommand(string Symbol, string Market, decimal Price, decimal Quantity, string TradeType)
    : ICommand<TradeDto>;

// Handler
public sealed class PlaceTradeCommandHandler : IRequestHandler<PlaceTradeCommand, Result<TradeDto>>
{
    private readonly ITradeRepository _repo;
    private readonly IUnitOfWork _uow;

    public async Task<Result<TradeDto>> Handle(PlaceTradeCommand cmd, CancellationToken ct)
    {
        var trade = Trade.Place(StockSymbol.Create(cmd.Symbol), Money.Create(cmd.Price), ...);
        _repo.Add(trade);
        await _uow.SaveChangesAsync(ct);
        return Result.Success(TradeDto.From(trade));
    }
}
```

### Response 格式
```json
// 成功列表
{ "data": [...], "meta": { "total": 100, "page": 1, "limit": 20 } }
// 成功單筆
{ "data": { ... } }
// 錯誤
{ "error": { "code": "TRADE_NOT_FOUND", "message": "交易紀錄不存在" } }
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

## PostgreSQL / EF Core 規則

- 時間戳記：一律 `TIMESTAMPTZ`，**禁用 `TIMESTAMP`**（EF Core: `HasColumnType("timestamptz")`）
- 金額：`NUMERIC(15,2)`（EF Core: `HasPrecision(15, 2)`）；價格：`NUMERIC(15,4)`
- PK：`BIGSERIAL`（EF Core: `UseIdentityAlwaysColumn()`）
- Migration 用 `dotnet ef migrations add` 產生，**不手寫 SQL**
- Entity Configuration 放 `Configurations/` 資料夾，實作 `IEntityTypeConfiguration<T>`
- Index 命名：`idx_{table}_{columns}`

---

## 目錄速查

```
src/
  PFM.Domain/
    Aggregates/          # Aggregate Roots + Strongly-Typed IDs + Domain Events
    ValueObjects/        # Money, StockSymbol, Quantity（不可變）
    Repositories/        # ITradeRepository, IUnitOfWork（interface only）
    Common/              # AggregateRoot<T>, Entity<T>, IDomainEvent

  PFM.Application/
    Trades/Commands/     # PlaceTradeCommand + Handler + Validator
    Trades/Queries/      # GetTradesQuery + Handler
    Common/Behaviors/    # Logging / Validation / Transaction / Performance
    Common/Result.cs     # Result<T> pattern
    Abstractions/        # IPriceProvider（外部資料 Port）

  PFM.Infrastructure/
    Persistence/
      PfmDbContext.cs
      Configurations/    # IEntityTypeConfiguration<T>
      Repositories/      # 實作 + Scrutor Decorator
      Migrations/        # EF Core migrations
    Providers/           # TwseProvider, FinMindProvider（實作 IPriceProvider）

  PFM.API/
    Endpoints/           # TradesEndpoints, PortfolioEndpoints（extension methods）
    Program.cs           # DI 組裝、Pipeline 註冊

frontend/src/
  api/types.ts           # 後端對應型別
  api/client.ts          # axios instance
  stores/                # Pinia stores
  composables/           # 可複用邏輯
  views/                 # 路由頁面
  components/            # 可複用元件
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
- EF Core 使用參數化查詢，**禁止字串拼接 SQL**
- 錯誤回傳不得包含 stack trace 或 DB 內部資訊


---

## Skills（Superpower 工具箱）

遇到以下情境時，呼叫對應 skill 取得完整的 C# 模板與指引：

| 情境 | Skill |
|------|-------|
| 設計 Domain Aggregate、Value Object、Domain Event | `ddd-aggregate` |
| 新增 CQRS Command 或 Query、FluentValidation Validator | `cqrs-handler` |
| 設定 MediatR Pipeline Behaviors（AOP） | `mediatr-pipeline` |
| 實作 Repository、UnitOfWork、Scrutor Decorator | `efcore-repository` |
| 建立完整全端功能切片（DB→API→Vue） | `scaffold-feature` |
| 實作回測策略與引擎 | `backtest-engine` |
| 串接外部價格資料來源 | `price-sync` |
| 損益/均成本/TWR 計算 | `pnl-calculation` |

---

## Agents（專責子代理）

需要執行複雜多步驟任務時，呼叫對應 agent 自主完成：

| 任務類型 | Agent |
|----------|-------|
| C# Minimal API、Domain Aggregate、CQRS Handler、EF Core Migration、單元測試 | `Backend Agent` |
| PostgreSQL schema 設計、Migration、查詢優化、索引規劃 | `Database Agent` |
| Vue 3 頁面、元件、Pinia store、ECharts 圖表、路由設定 | `Frontend Agent` |
| 外部資料爬取、TWSE/FinMind/Fugle 整合、PriceProvider 實作、排程同步 | `Data Pipeline Agent` |

---

## Superpowers Workflow

本專案採用與 [obra/superpowers](https://github.com/obra/superpowers) 對齊的工作流。遇到中大型任務時，不要直接跳去寫碼，先依序檢查以下 methodology skills：

| 階段 | Skill | 作用 |
|------|-------|------|
| 啟動 | `using-superpowers` | 決定是否需要先設計、先寫計畫、或先驗證問題 |
| 設計 | `brainstorming` | 把模糊需求收斂成可驗收設計 |
| 隔離 | `using-git-worktrees` | 需要平行分支或風險較高變更時，先隔離工作空間 |
| 規劃 | `writing-plans` | 拆成小步驟、明確到檔案與驗證方式 |
| 批次執行 | `executing-plans` | 依計畫逐步執行，保留 checkpoint 與驗證 |
| 實作 | `test-driven-development` | 能先寫測試就先走 RED-GREEN-REFACTOR |
| 偵錯 | `systematic-debugging` | 先重現、先收斂、先驗證，不做猜測式修補 |
| 執行 | `subagent-driven-development` | 多步驟或可平行任務，交給子代理分工執行 |
| 審查 | `requesting-code-review` | 完成前先做 findings-first review |
| 完成 | `verification-before-completion` | 回報前先做最後可執行驗證 |
| 收尾 | `finishing-a-development-branch` | 任務結束時整理驗證結果與後續 git 動作 |

### 專案內搭配方式

- 先用 methodology skills 決定流程，再呼叫本專案的 domain skills，例如 `cqrs-handler`、`price-sync`、`pnl-calculation`
- 若是跨多層切片，先走 `brainstorming` / `writing-plans`，再交給 `Backend Agent`、`Frontend Agent` 或 `Database Agent`
- 若要開分支、切 worktree 或整理交付，使用 `using-git-worktrees` 與 `finishing-a-development-branch`
- 若任務很小且需求明確，可跳過 brainstorming，但不能跳過 `verification-before-completion`
