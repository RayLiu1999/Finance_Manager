# PFM 後端架構優化路線圖 (ROADMAP)

> **最後更新**：2026-06-05
> **狀態**：已核准，準備開始執行
> **範圍**：聚焦 Trades + Portfolio 核心流程，Assets / Cashflows / Goals 模組延後至後續計畫

---

## 目標

將 PFM 後端從「正確的 Clean Architecture 骨架」提升為「可運行的生產級架構」。
目前所有 Handler 均為 stub、Behaviors 為空、測試為零——本路線圖旨在逐步填補這些缺口。

---

## 總覽

```mermaid
gantt
    title PFM 後端優化路線圖
    dateFormat  YYYY-MM-DD
    axisFormat %m/%d

    section Sprint 1 — 核心業務
    Trades Handler 實作           :s1a, 2026-06-06, 3d
    Portfolio Handler 實作        :s1b, after s1a, 2d
    Domain Tests                  :s1c, after s1a, 3d

    section Sprint 2 — AOP 管線
    4 個 Pipeline Behaviors       :s2a, after s1c, 3d
    FluentValidation Validators   :s2b, after s2a, 2d
    DI 模組化封裝                 :s2c, after s2b, 1d

    section Sprint 3 — 錯誤與防護
    ErrorCode Enum + Result 重構  :s3a, after s2c, 2d
    FormatExceptionMiddleware     :s3b, after s3a, 1d
    Architecture Tests            :s3c, after s3b, 2d

    section Sprint 4 — 測試補全
    Application Tests             :s4a, after s3c, 3d
    測試專案加入 Solution          :s4b, after s4a, 1d

    section Sprint 5 — 可觀測性
    Correlation ID Middleware     :s5a, after s4b, 1d
    Health Check 分層             :s5b, after s5a, 1d
    IClock 時間抽象               :s5c, after s5b, 1d
```

---

## 設計決策記錄

| # | 決策 | 結果 | 說明 |
|---|------|------|------|
| 1 | ErrorCode 格式 | **6 位數 Enum**（如 `400_001`） | HTTP 映射 = `code / 1000`，型別安全、前端對接方便 |
| 2 | Portfolio 持倉歸零處理 | **待定** | 目前保留防禦性寫法 `if (Quantity < 0) Quantity = 0m;`，後續再決定是否改為 Result Pattern |
| 3 | Assets / Cashflows / Goals | **延後** | 本計畫聚焦 Trades + Portfolio，其餘模組待核心流程穩定後再實作 |
| 4 | Validation 失敗策略 | **Result.Failure（不 throw）** | 參考 Example 1 的 ValidationDecorator，符合 AGENTS.md 規範 |

---

## Sprint 1 — 核心業務邏輯

**目標**：讓 Trades + Portfolio 的完整 CRUD 流程能端到端跑通。

### 1.1 Trades Handler 實作

| 操作 | 檔案 | 說明 |
|------|------|------|
| MODIFY | `Application/Trades/Commands/PlaceTrade/PlaceTradeCommand.cs` | 注入 Repository，建立 Trade Aggregate，更新 Portfolio |
| MODIFY | `Application/Trades/Commands/UpdateTrade/UpdateTradeCommand.cs` | 反向回滾舊影響 → 套用新值 |
| MODIFY | `Application/Trades/Commands/DeleteTrade/DeleteTradeCommand.cs` | 反向回滾 Portfolio + Remove Trade |
| MODIFY | `Application/Trades/Queries/GetTrades/GetTradesQuery.cs` | 呼叫 `GetPagedAsync` + 映射 DTO |
| MODIFY | `Application/Trades/Queries/GetTradeById/GetTradeByIdQuery.cs` | 呼叫 `GetByIdAsync` + 映射 DTO |

**PlaceTradeCommandHandler 邏輯**：

```
1. 解析 TradeDate 字串為 DateOnly
2. Trade.Place() 建立 Aggregate
3. 若 TradeType == BUY：
   - Portfolio 不存在 → Portfolio.Create() + ApplyBuy()
   - Portfolio 已存在 → 直接 ApplyBuy()
4. 若 TradeType == SELL：
   - Portfolio 不存在 → Result.Failure(PortfolioNotFound)
   - 持倉不足 → Result.Failure(InsufficientHolding)（待定）
   - 正常 → ApplySell()
5. SaveChangesAsync()
6. 回傳 TradeDto.From(trade)
```

### 1.2 Portfolio Handler 實作

| 操作 | 檔案 | 說明 |
|------|------|------|
| MODIFY | `Application/Portfolio/Queries/PortfolioQueries.cs` | 呼叫 `GetAllAsync()` + 映射 DTO |

### 1.3 DTO 映射

| 操作 | 檔案 | 說明 |
|------|------|------|
| MODIFY | `Application/Trades/DTOs/TradeDto.cs` | 新增 `static TradeDto From(Trade)` 映射方法 |

### 1.4 Domain Tests

| 操作 | 檔案 | 測試數量 |
|------|------|---------|
| NEW | `tests/PFM.Domain.Tests/PFM.Domain.Tests.csproj` | — |
| NEW | `tests/PFM.Domain.Tests/Aggregates/TradeTests.cs` | 6 |
| NEW | `tests/PFM.Domain.Tests/Aggregates/PortfolioTests.cs` | 6 |
| NEW | `tests/PFM.Domain.Tests/ValueObjects/MoneyTests.cs` | 4 |
| NEW | `tests/PFM.Domain.Tests/ValueObjects/QuantityTests.cs` | 4 |
| NEW | `tests/PFM.Domain.Tests/ValueObjects/StockSymbolTests.cs` | 3 |

**測試重點**：

- Trade：`TotalAmount` 計算（買入 vs 賣出）、Domain Event 觸發、Update 重算
- Portfolio：加權平均成本、已實現損益、未實現損益、持倉歸零
- Value Objects：邊界值（負數、空字串、超長）、運算正確性

---

## Sprint 2 — AOP 管線與驗證

**目標**：建立 MediatR Pipeline Behaviors + FluentValidation，每個 Request 自動經過日誌 → 驗證 → 效能監控。

### 2.1 Pipeline Behaviors（執行順序由外到內）

```
HTTP Request
    ↓ sender.Send(command)
[1] LoggingBehavior        ← 記錄 Command/Query 名稱、執行耗時
[2] ValidationBehavior     ← FluentValidation，失敗回 Result.Failure（不 throw）
[3] PerformanceBehavior    ← 超過 500ms 發 Warning log
[4] TransactionBehavior    ← 只對 ICommand 包 DB Transaction
[5] Handler                ← Domain Aggregate + Repository
    ↓
Result<T>
```

| 操作 | 檔案 | 說明 |
|------|------|------|
| NEW | `Application/Common/Behaviors/LoggingBehavior.cs` | 結構化日誌 + 耗時 |
| NEW | `Application/Common/Behaviors/ValidationBehavior.cs` | FluentValidation 整合 |
| NEW | `Application/Common/Behaviors/PerformanceBehavior.cs` | 慢查詢警告 |
| NEW | `Application/Common/Behaviors/TransactionBehavior.cs` | 僅 ICommand 啟用 Transaction |

### 2.2 FluentValidation Validators

| 操作 | 檔案 | 驗證規則 |
|------|------|---------|
| NEW | `Application/Trades/Commands/PlaceTrade/PlaceTradeCommandValidator.cs` | Symbol NotEmpty、Quantity > 0、TradeType ∈ {BUY, SELL} 等 |
| NEW | `Application/Trades/Commands/UpdateTrade/UpdateTradeCommandValidator.cs` | 類似 PlaceTrade + Id > 0 |

### 2.3 DI 模組化封裝

| 操作 | 檔案 | 說明 |
|------|------|------|
| NEW | `Application/DependencyInjection/ServiceCollectionExtensions.cs` | `AddApplication()` |
| NEW | `Infrastructure/DependencyInjection/ServiceCollectionExtensions.cs` | `AddInfrastructure()` |
| MODIFY | `API/Program.cs` | 替換手動註冊為 `AddApplication()` + `AddInfrastructure()` |

**重構前後對比**：

```diff
- // ── Database ──
- builder.Services.AddDbContext<PfmDbContext>(...);
- // ── Repositories & UnitOfWork ──
- builder.Services.AddScoped<ITradeRepository, EfCoreTradeRepository>();
- builder.Services.AddScoped<IPortfolioRepository, EfCorePortfolioRepository>();
- builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
- // ── MediatR ──
- builder.Services.AddMediatR(cfg => { ... });

+ builder.Services.AddApplication();
+ builder.Services.AddInfrastructure(builder.Configuration);
```

---

## Sprint 3 — 錯誤處理與架構守衛

**目標**：統一錯誤碼、全域例外攔截、架構規則自動化驗證。

### 3.1 ErrorCode Enum（6 位數）

| 操作 | 檔案 | 說明 |
|------|------|------|
| NEW | `Application/Common/ErrorCode.cs` | 6 位數 Enum 定義 |
| MODIFY | `Application/Common/Result.cs` | `Error` 改用 `ErrorCode` 取代 `string Code` |
| MODIFY | `API/Extensions/ResultExtensions.cs` | HTTP 映射改為 `(int)code / 1000` |

```csharp
public enum ErrorCode
{
    // 400xxx — 驗證 / 業務規則錯誤
    InvalidRequest       = 400_001,
    InvalidTradeType     = 400_002,
    InsufficientHolding  = 400_003,

    // 404xxx — 資源不存在
    TradeNotFound        = 404_001,
    PortfolioNotFound    = 404_002,

    // 500xxx — 系統錯誤
    InternalServerError  = 500_000,
    DatabaseError        = 500_001,
    ExternalApiError     = 500_002,
}

// HTTP 狀態碼映射
// 400_001 / 1000 = 400 (Bad Request)
// 404_001 / 1000 = 404 (Not Found)
```

### 3.2 FormatExceptionMiddleware

| 操作 | 檔案 | 說明 |
|------|------|------|
| NEW | `API/Middleware/FormatExceptionMiddleware.cs` | 全域例外攔截 |
| MODIFY | `API/Program.cs` | 註冊 Middleware |

- Development：回傳 StackTrace
- Production：隱藏細節，回傳 `{ error: { code: 500000, message: "系統發生未預期錯誤" } }`
- `OperationCanceledException` → 不記 Error（使用者取消）

### 3.3 Architecture Tests（ArchUnitNET）

| 操作 | 檔案 | 規則數 |
|------|------|-------|
| NEW | `tests/PFM.Architecture.Tests/PFM.Architecture.Tests.csproj` | — |
| NEW | `tests/PFM.Architecture.Tests/LayerDependencyTests.cs` | 4 |

架構規則：
1. Domain 不依賴 Application / Infrastructure / API
2. Application 不依賴 Infrastructure / API
3. Infrastructure 不依賴 API
4. Handler 不直接使用 DbContext（必須透過 Repository）

---

## Sprint 4 — Application Tests

**目標**：Mock Repository 驗證 Handler 的業務邏輯正確性。

### 4.1 Handler Tests

| 操作 | 檔案 | 測試數量 |
|------|------|---------|
| NEW | `tests/PFM.Application.Tests/PFM.Application.Tests.csproj` | — |
| NEW | `tests/PFM.Application.Tests/Trades/PlaceTradeCommandHandlerTests.cs` | 6 |
| NEW | `tests/PFM.Application.Tests/Trades/UpdateTradeCommandHandlerTests.cs` | 4 |
| NEW | `tests/PFM.Application.Tests/Trades/DeleteTradeCommandHandlerTests.cs` | 4 |
| NEW | `tests/PFM.Application.Tests/Trades/GetTradesQueryHandlerTests.cs` | 3 |

**測試框架**：xUnit v3 + NSubstitute + Coverlet

**PlaceTradeCommandHandler 測試案例**：
- 買入新股票 → 建立 Portfolio 並 ApplyBuy
- 買入既有股票 → 更新 Portfolio
- 賣出持倉足夠 → 正確計算損益
- 賣出持倉不足 → 回傳 InsufficientHolding
- 賣出無持倉 → 回傳 PortfolioNotFound
- 成功後應呼叫 SaveChangesAsync

### 4.2 Validator Tests

| 操作 | 檔案 | 測試數量 |
|------|------|---------|
| NEW | `tests/PFM.Application.Tests/Validators/PlaceTradeCommandValidatorTests.cs` | 6 |

### 4.3 Solution 更新

| 操作 | 檔案 | 說明 |
|------|------|------|
| MODIFY | `PFM.slnx` | 加入 3 個測試專案至 `/tests/` folder |

```diff
 <Solution>
   <Folder Name="/src/">
     <Project Path="src/PFM.API/PFM.API.csproj" />
     <Project Path="src/PFM.Application/PFM.Application.csproj" />
     <Project Path="src/PFM.Domain/PFM.Domain.csproj" />
     <Project Path="src/PFM.Infrastructure/PFM.Infrastructure.csproj" />
   </Folder>
+  <Folder Name="/tests/">
+    <Project Path="tests/PFM.Domain.Tests/PFM.Domain.Tests.csproj" />
+    <Project Path="tests/PFM.Application.Tests/PFM.Application.Tests.csproj" />
+    <Project Path="tests/PFM.Architecture.Tests/PFM.Architecture.Tests.csproj" />
+  </Folder>
 </Solution>
```

---

## Sprint 5 — 可觀測性基礎

**目標**：最低限度的請求追蹤與健康檢查，為 Phase 2 打基礎。

### 5.1 Correlation ID

| 操作 | 檔案 | 說明 |
|------|------|------|
| NEW | `API/Middleware/CorrelationIdMiddleware.cs` | UUID v7 + Serilog LogContext + Response Header |

### 5.2 Health Check 分層

| 操作 | 檔案 | 說明 |
|------|------|------|
| MODIFY | `API/Program.cs` | `/live`（self）+ `/health`（含 PostgreSQL） |

### 5.3 IClock 時間抽象

| 操作 | 檔案 | 說明 |
|------|------|------|
| NEW | `Domain/Common/IClock.cs` | 介面定義 |
| NEW | `Infrastructure/SystemClock.cs` | `DateTimeOffset.UtcNow` 實作 |
| MODIFY | `Domain/Aggregates/Trade/Trade.cs` | `Place()` 改為接受 `DateTimeOffset createdAt` 參數 |

---

## 驗證方式

### 自動化測試

```bash
# Sprint 1 完成後
cd backend
dotnet test tests/PFM.Domain.Tests --verbosity normal

# Sprint 4 完成後（所有測試）
dotnet test --verbosity normal

# 驗證建置
dotnet build PFM.slnx
```

### 手動驗證

| Sprint | 驗證項目 |
|--------|---------|
| 1 | 透過 Swagger 執行完整 CRUD：新增交易 → 查詢列表 → 查詢持倉 → 更新交易 → 刪除交易 |
| 2 | 送錯誤格式 Request → ValidationBehavior 回傳 `400` + 正確錯誤訊息 |
| 3 | 驗證 `FormatExceptionMiddleware` 在 Development / Production 的不同回應 |
| 5 | Response Header 包含 `X-Correlation-Id`、`/live` 與 `/health` 端點正常 |

---

## 未來擴展（不在本計畫範圍）

以下項目將在核心流程穩定後另行規劃：

| 項目 | 預計時機 | 說明 |
|------|---------|------|
| Assets / Cashflows / Goals Handler | Phase 1 後期 | 三個模組的 stub 實作 |
| Value Object 整合至 Aggregate | Phase 1 後期 | `Trade.Place()` 改用 `StockSymbol`、`Money`、`Quantity` |
| OpenTelemetry + TracingBehavior | Phase 2 | 回測引擎效能追蹤 |
| `[LoggerMessage]` Source Generator | Phase 2 | 高效能結構化日誌 |
| IPriceProvider 韌性管線（Polly） | Phase 2 | Retry + Circuit Breaker + 快取 |
| SharedKernel 專案抽離 | Phase 2 | `Result`、`Error`、Entity 基底移入獨立專案 |
| Sentry Sink | Phase 3 | Production 錯誤監控 |
| API 版本控制 | Phase 3 | `Asp.Versioning.Mvc` |
| Prometheus Metrics | Phase 3 | HTTP 效能指標 |
| 前端測試（Vitest + Playwright） | Phase 3 | Component + E2E 測試 |
| CI/CD Pipeline | Phase 3 | GitHub Actions：build → test → coverage → Docker |
