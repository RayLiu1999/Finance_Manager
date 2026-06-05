# ServiceCluster-Housekeeper.CommunitySN 專案架構解析文件

本文件旨在提供 `ServiceCluster-Housekeeper.CommunitySN` 專案的完整架構解析，詳細說明系統的設計模式、分層架構、請求生命週期，以及可觀測性（Trace、Error、Log）的具體實作細節。

---

## 1. 總體架構設計 (Overall Architecture)

本專案採用 **DDD (Domain-Driven Design, 領域驅動設計)** 與 **Clean Architecture (乾淨架構)**，並結合 **CQRS (Command Query Responsibility Segregation, 命令查詢職責分離)** 模式。

### 1.1 分層架構與職責

整個系統程式碼位於 `src` 目錄下，分為五大層級，依賴關係為**由外向內**單向依賴，核心領域層不依賴任何外部基礎設施：

```text
  [ Housekeeper.WebApi ] (最外層：HTTP 進入點、Controllers、Middlewares)
           │
           ▼
  [ Housekeeper.Application ] (應用層：Use Cases、CQRS Handlers、Behaviors/Decorators)
           │
           ├──────────────────────────────┐
           ▼                              ▼
  [ Housekeeper.Domain ] (領域核心)   [ Housekeeper.Infrastructure ] (基礎設施實作)
           ▲                              │
           │                              │
           └──────────────────────────────┘
                          ▲
                          │
             [ Housekeeper.SharedKernel ] (共享內核)
```

1. **[Housekeeper.SharedKernel](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.SharedKernel)**：共享內核
   - 提供跨模組的基礎型別與通用工具。
   - 包含 `Result` Pattern 封裝、通用 `Exceptions`、JSON 序列化設定 `JsonOptionsProvider`、不可變值物件基底類別等。
2. **[Housekeeper.Domain](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Domain)**：領域模型與業務核心
   - 包含系統最核心的業務規則與實體模型（Entities、Aggregates、Value Objects、Domain Services、Repositories 介面）。
   - 完全不依賴外部技術框架、資料庫或第三方套件。
3. **[Housekeeper.Application](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Application)**：應用邏輯層
   - 定義系統的使用案例（Use Cases），實現 CQRS 命令與查詢分離。
   - 定義基礎設施的抽象介面（Abstractions），如 `IDatabase`、`IDistributedLock`、`IClock`。
   - 使用 MediatR 類似風格的 `ICommandHandler` 與 `IQueryHandler`，並結合裝飾器模式（Decorators）進行橫切關注點（Cross-cutting Concerns）處理。
4. **[Housekeeper.Infrastructure](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Infrastructure)**：基礎設施層
   - 實作 Application 層定義的抽象介面。
   - 包含 EF Core 資料庫存取、Redis 快取與分散式鎖、Serilog 日誌、OpenTelemetry 追蹤及時間服務等具體技術實作。
5. **[Housekeeper.WebApi](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi)**：展示層與外部進入點
   - 負責 HTTP Request/Response 處理、路由分發、API 版本控制、API Key 安全認證。
   - 配置 HTTP 中介軟體管線（Middleware Pipeline），將最終處理結果透過 `ResultExtensions` 轉換為標準 HTTP JSON Response。

---

## 2. CQRS 管道與裝飾器模式 (CQRS Pipeline & Decorators)

本專案在 [ServiceCollectionExtensions.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Application/DependencyInjection/ServiceCollectionExtensions.cs) 中利用 **Scrutor** 套件，在 DI 容器註冊時，對所有 `ICommandHandler` 與 `IQueryHandler` 自動套用三層 Decorator。

當 Web API 發起 Handler 呼叫時，執行順序**由外至內**如下：

```text
Request ──> [ TracingDecorator ] ──> [ LoggingDecorator ] ──> [ ValidationDecorator ] ──> [ 核心 Handler ]
                                                                                               │
Response <── [ Tracing 記錄結果 ] <── [ Log 記錄結果/錯誤 ] <── [ 驗證成功回傳 ] <──────────────┘
```

### 2.1 執行順序與設計職責
1. **[TracingDecorator](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Application/Abstractions/Behaviors/TracingDecorator.cs)**：
   - 最外層。負責建立 OpenTelemetry 的 Activity (Span)，記錄 Command/Query 的 Namespace、名稱、執行成功狀態。
   - 當 Handler 回傳失敗或拋出異常時，將錯誤資訊序列化並寫入 Activity Event 中，同時將 Span 狀態設為 Error。
2. **[LoggingDecorator](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Application/Abstractions/Behaviors/LoggingDecorator.cs)**：
   - 中間層。負責結構化日誌記錄，列印 `Processing` 與 `Completed` 日誌。
   - 若執行失敗，會將包含錯誤代碼與訊息的 `Result` 物件序列化為 JSON，並以 `LogLevel.Error` 級別記錄。
3. **[ValidationDecorator](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Application/Abstractions/Behaviors/ValidationDecorator.cs)**：
   - 最內層。負責對輸入參數進行檢核。
   - 使用 **FluentValidation** 收集所有驗證失敗，若存在驗證失敗（Failures），則**不拋出異常**，直接中斷執行並回傳 `Result.Failure(ValidationError)`。

---

## 3. 分散式追蹤機制 (Trace)

專案整合了 **OpenTelemetry (OTLP)**，實現完整的端到端分散式追蹤。

### 3.1 TracingDecorator 追蹤記錄
在 `TracingDecorator` 中，利用 `ActivitySource` 來手動建立內部處理的 Span：
- **ActivitySource 名稱**：必須為 `"Housekeeper"` 才能被 OTLP 匯出器收集。
- **Tag 屬性綁定**：
  - `app.request.kind`：區分為 `"command"` 或 `"query"`。
  - `app.request.name`：請求的型別名稱（例如 `CommunitSNGetNextBySNRequest`）。
  - `app.request.namespace`：型別的命名空間。
  - `app.result.success`：標記最終 Result 的 `IsSuccess` 布林值。
- **錯誤標記**：
  - 若 `result.IsSuccess` 為 `false`，則將 Activity 狀態設置為 `ActivityStatusCode.Error`，並將整個 Result 序列化成 JSON 字串，以 `ActivityEvent` 方式附加至 Span。
  - 若捕獲例外（Exception），除了設置 `ActivityStatusCode.Error`，還會呼叫 `activity?.AddException(ex)` 記錄例外堆疊，並繼續往外拋出例外。

### 3.2 Web API 與 OpenTelemetry 整合
在 [Program.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi/Program.cs#L220-L250) 中進行 OpenTelemetry 的配置：
- 追蹤來源包含自訂的 `"Housekeeper"`、EF Core (`AddEntityFrameworkCoreInstrumentation`)、HTTP 請求 (`AddHttpClientInstrumentation`) 以及 ASP.NET Core 主機 (`AddAspNetCoreInstrumentation`)。
- **篩選機制 (Filter)**：為了減少無意義的 Metrics 與 Trace 雜訊，僅追蹤路由以 `/api` 開頭的請求：
  ```csharp
  options.Filter = (httpContext) => httpContext.Request.Path.StartsWithSegments("/api", StringComparison.OrdinalIgnoreCase);
  ```
- OTLP Exporter 採用 **gRPC** 協議，匯出端點由配置檔中的 `OtlpSettings:ExportEndpoint` 指定。

### 3.3 Correlation ID 傳播與關聯
為了在微服務或非同步流程中串接日誌與追蹤，系統實作了 Correlation ID 機制：
1. **唯一值產生**：在 [CorrelationIdProvider.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Infrastructure/CorrelationId/CorrelationIdProvider.cs) 中，每當需要產生新的 Correlation ID 時，使用基於時間排序的 UUID v7：
   ```csharp
   Guid.CreateVersion7(DateTimeOffset.UtcNow).ToString()
   ```
2. **中介軟體啟用**：Web API 啟動時註冊 `app.UseCorrelationId()`。此元件會自動攔截 HTTP Headers，若客戶端沒有帶入 Correlation ID，則自動產生一個，並將其注入到非同步的 `CorrelationContext` 中，且在 Response Header 中回傳。
3. **Sentry 關聯**：[SentryMiddleware.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi/Middlewares/SentryMiddleware.cs) 在請求發起時，將該請求的 Correlation ID 綁定到 Sentry SDK 的 Scope Tag：
   ```csharp
   SentrySdk.ConfigureScope(scope => scope.SetTag(CorrelationIdOptions.DefaultHeader, correlationContextAccessor.CorrelationContext.CorrelationId));
   ```
4. **Log Context 注入**：`AddCustomCorrelationId` 配置中設定 `options.AddToLoggingScope = true`，自動將 Correlation ID 注入到 Serilog 的 Logging Scope，確保每一行 Log 都帶有相同的追蹤 ID。

---

## 4. 錯誤處理機制 (Error Handling)

本專案採用 **Result Pattern** 作為核心錯誤處理策略，避免使用昂貴且難以追蹤的 Exception 來控制業務流程。

### 4.1 Result Pattern 設計

實作程式碼位於 SharedKernel 的 `Results` 目錄下：
- **[Result.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.SharedKernel/Results/Result.cs)**：
  - 屬性 `Status` 代表結果狀態（`1`：成功；`0`：業務錯誤；`-1`：系統意外錯誤）。
  - `IsSuccess` 唯讀屬性返回 `Status == 1`。
  - 建構子中存在嚴格約束：**成功時不能有 ErrorMessage，失敗時必須有 ErrorMessage**，否則拋出 `ArgumentException`。
- **[ErrorCode.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.SharedKernel/Results/ErrorCode.cs)**：
  - 以 Enum 定義錯誤代碼。其數值格式為 `[HTTP狀態碼] + [三位自訂碼]`（例如 `ValidationError = 400001`, `InternalServerError = 500000`）。
- **[ErrorMessage.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.SharedKernel/Results/ErrorMessage.cs)**：
  - 封裝自訂錯誤代碼與文字描述，並提供 `HttpStatus` 的對應。
  - **HTTP 狀態碼映射邏輯**：
    利用 `HttpStatus => Code / 1000` 運算，非常優雅地將自訂大代碼直接除以 1000 得到標準 HTTP 狀態碼：
    $$\text{HttpStatus} = \lfloor \frac{\text{ErrorCode Value}}{1000} \rfloor$$
    例如：$400001 \div 1000 = 400$ (Bad Request)；$500000 \div 1000 = 500$ (Internal Server Error)。

### 4.2 Web API 回傳轉換 (Result to IResult)
在展示層，Controller 不直接回傳 ASP.NET Core 的 `ActionResult`，而是一律回傳 `IResult`。
透過 [ResultExtensions.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi/Extensions/ResultExtensions.cs) 的擴充方法 `ToIResult()` 進行轉換：
- **成功**：HTTP 狀態碼固定為 `200 OK`。
- **失敗**：根據 `ErrorMessage.HttpStatus` 解析出對應的 HTTP 狀態碼（如 400, 401, 500），並將完整的 `Result` 序列化為 JSON Body 回傳客戶端。

### 4.3 全域例外攔截中介軟體 (FormatExceptionMiddleware)
對於代碼未捕獲的嚴重運行時異常（例如資料庫斷線、未預期的空值引用），由位於最內層的 [FormatExceptionMiddleware.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi/Middlewares/FormatExceptionMiddleware.cs) 進行全域捕捉：
1. **日誌記錄**：使用 `logger.LogError(exception, ...)` 記錄完整堆疊。
2. **例外映射**：
   - `HttpRequestException` 映射至 `ErrorCode.ServiceUnavailable` (503)。
   - `NotImplementedException` 映射至 `ErrorCode.NotImplemented` (501)。
   - 其他例外一律映射至 `ErrorCode.InternalServerError` (500)。
3. **環境分流**：
   - **Development (開發環境)**：錯誤描述 `Description` 會帶入 `exception.ToString()`，方便開發人員直接於 Response 看到調用棧。
   - **Staging / Production (正式環境)**：錯誤描述隱藏具體細節，回傳安全的通用錯誤提示（如「系統異常，請稍後再試」），避免資安洩漏。
4. **輸出包裝**：將其包裝為 `Result.Unexpected(errorMessage)` 並序列化為 JSON Body，返回對應的 HTTP 狀態碼。

---

## 5. 日誌記錄機制 (Logging)

本專案採用 **Serilog** 作為日誌框架，並結合 ASP.NET Core 內建的 `ILogger` 做高效能結構化日誌記錄。

### 5.1 LoggerMessage Source Generator 高效記錄
在 [LoggingDecorator.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Application/Abstractions/Behaviors/LoggingDecorator.cs#L95-L114) 中，日誌列印不使用一般的字串拼接，而是採用 .NET 推薦的 **LoggerMessage 屬性源產生器**。這可以避免裝箱（Boxing）與多餘的字串分配，提升極高併發下的系統效能：
```csharp
[LoggerMessage(EventId = 1000, Level = LogLevel.Information, Message = "【Application】【Command Name:{commandName}】| Message:Processing command")]
public static partial void LogCommandProcessing(this ILogger logger, string commandName);
```
- **日誌事件 ID 定義**：
  - `1000` / `1001`：Command 處理開始與順利結束。
  - `1010` / `1011`：Query 處理開始與順利結束。
  - `3000` / `3010`：Command 或 Query 執行失敗。此時會將回傳的 `Result` 序列化為 JSON 字串並作為 `resultJson` 結構化屬性寫入日誌，便於 Seq 等集中式日誌系統檢索。

### 5.2 Serilog 串接與輸出匯出器 (Sinks)
在 [Program.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi/Program.cs#L161-L214) 中配置 Serilog 輸出管道：
1. **Console Sink (控制台)**：
   - 開發環境限制在 `Information` 以上級別；Staging/Production 環境下，控制台僅列印 `Error` 以上級別以避免佔用容器輸出 I/O。
2. **Seq Sink (集中式日誌)**：
   - 將所有結構化日誌（包含 Log Scope 注入的屬性）實時發送至 Seq 伺服器。
3. **Sentry Sink (錯誤警報與追蹤)**：
   - 僅收集 `Error` 級別以上的嚴重事件。
   - **環境過濾**：使用 `options.SetBeforeSend(@event => !isNoticeEnvironment ? null : @event)`，只在 Staging 與 Production 環境上報 Sentry，避免開發人員的本機測試警報干擾生產監控。
4. **OpenTelemetry Log Exporter**：
   - 將結構化日誌同時以 OTLP gRPC 格式推送到 OpenTelemetry 收集器，將服務名稱、環境、建置版號與日誌緊密結合。

### 5.3 HttpContextLogMiddleware (HTTP 屬性綁定)
[HttpContextLogMiddleware.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.WebApi/Middlewares/HttpContextLogMiddleware.cs) 會在每個 HTTP 請求開始時，將請求相關上下文包裝成 Dictionary：
- `IpAddress`：遠端客戶端 IP
- `Path`：請求網址路徑
- `Method`：HTTP 動作 (GET/POST...)
- `Protocol`：HTTP 協議版本
- `Headers`：特定 Headers（如 `x-forwarded-for`、`User-Agent` 等）

並透過 `logger.BeginScope(properties)` 將其綁定到該非同步請求的生命週期日誌中。在這之後，所有此請求觸發的 Application Log（包括真正的 Handler Log）都會自動附帶這些 HTTP 上下文屬性。

---

## 6. 核心業務併發與韌性管線

專案的核心功能「社區序號產生器」(`ICommunitSNGeneratorService`) 對於併發安全要求極高。
專案在 [ServiceCollectionExtensions.cs](file:///c:/Users/ray.liu_smartdaily/source/repos/ServiceCluster-Housekeeper.CommunitySN/src/Housekeeper.Infrastructure/DependencyInjection/ServiceCollectionExtensions.cs#L92-L95) 中利用 Scrutor 的 `Decorate` 將產生器包裝成多層管線：

```text
客戶端請求
   │
   ▼
[ SemaphoreSlim 裝飾器 ]  ──> 限制單一 Process 內部的併發執行，避免本機多執行緒競爭
   │
   ▼
[ Polly Policy 裝飾器 ]   ──> 實作 Retry 與 Circuit Breaker 機制，在發生暫時性錯誤時自動重試
   │
   ▼
[ Redis 分散式鎖裝飾器 ]  ──> 使用 Redis Distributed Lock 進行跨 Pod / 跨實例的水平鎖定，序列化全局請求
   │
   ▼
[ 核心產生器服務 (DB) ]    ──> 於資料庫 Transaction 內執行讀號、判斷跨月初始化、累加計數與儲存變更
```

這項高度韌性設計與專案的日誌、追蹤、例外捕獲機制緊密配合，確保在高併發、網路波動、資料庫鎖爭用等惡劣環境下，序號產生的**正確性**與**唯一性**。

---

## 7. 認證與版本控制 (Authentication & Versioning)

### 7.1 ApiKey 驗證與安全
- **驗證方式**：採用自訂的 ApiKey 驗證機制。
- **實作**：由 `ApiKeyAuthenticationHandler` 承接，檢查 HTTP Header 中是否包含 `AuthenticationHeaderNames.ApiKeyHeader` 定義的 Key。
- **套用範圍**：Controller 類別上標註 `[ApiKeyAuthentication]` 進行防護，若驗證失敗，會回傳 HTTP 401 Unauthorized。

### 7.2 API 版本控制
- **路由設計**：路由模板固定為 `api/v{version:apiVersion}/[controller]`。
- **讀取方式**：透過 `UrlSegmentApiVersionReader` 從網址路徑中解析 API 版本（例如 `/api/v1/communitysn/...`）。
- **Swagger 整合**：配置 `AddApiExplorer` 將 `{version}` 自動替換為具體版本，讓開發人員在 Swagger UI 上能分版本測試。
