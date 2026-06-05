# Housekeeper Core 系統架構解析說明文件

本文件提供 **ServiceCluster-Housekeeper.Core** 專案最完整的系統架構與設計解析。本專案是一個基於 **領域驅動設計 (Domain-Driven Design, DDD)**、**乾淨架構 (Clean Architecture)** 以及 **命令查詢職責分離 (CQRS)** 模式建構的高效能單體服務。

---

## 1. 架構大局與依賴關係

本專案嚴格遵守乾淨架構的依賴方向：**由外向內依賴**。核心領域層不依賴任何外部框架或基礎設施，確保商業邏輯的純粹性與可測試性。

```mermaid
graph TD
    WebApi[Housekeeper.WebApi / API 介接層] --> Application[Housekeeper.Application / 應用程式用例層]
    WebApiExportUpload[Housekeeper.WebApiExportUpload] --> Application
    Application --> Domain[Housekeeper.Domain / 領域模型層]
    Infrastructure[Housekeeper.Infrastructure / 基礎設施層] --> Application
    Infrastructure --> Domain
    Application --> SharedKernel[Housekeeper.SharedKernel / 跨層共用核心]
    Domain --> SharedKernel
```

### 專案分層職責說明

*   **`Housekeeper.SharedKernel`**：跨層共用核心。定義了 `Result` 模式、通用的 `BaseException`、系統專屬的 `ErrorCode`、不變性值物件（Value Objects）以及共用的 JSON 序列化設定。
*   **`Housekeeper.Domain`**：領域模型層。包含核心領域模型（Entities、Aggregates、Value Objects）與領域例外，不依賴任何外部框架（如 Entity Framework 或 ASP.NET Core）。
*   **`Housekeeper.Application`**：應用程式用例層。定義所有 CQRS 的 Handler 與 Request/Response 契約。此層僅依賴抽象介面（`Abstractions/`），所有與資料庫、Redis、外部 API、佇列（Queue）的互動皆在此定義抽象介面，實作則由基礎設施層注入。
*   **`Housekeeper.Infrastructure`**：基礎設施層。負責實作 `Application` 層所定義的抽象。包含 EF Core / Dapper 與 MySQL 的資料庫存取、Redis 快取與分散式鎖、外部 HTTP API 整合（如 BillKGI, BillSinoPac, CloudFunction, HousekeeperNotification 等 ApiClients，並透過 Decorator 模式加上快取），以及 MassTransit 訊息發送與接收。
*   **`Housekeeper.WebApi` 與 `Housekeeper.WebApiExportUpload`**：對外溝通介接層，定位類似 **API Gateway**。負責處理路由、API 版本控制、HTTP 認證與授權、全域例外攔截與回應格式化，本身不包含任何商業邏輯。控制器（Controllers）一律透過 DI 容器注入 MediatR 的 `IMediator`，將請求轉發至 Application 層，並統一格式化回傳結果。

---

## 2. Web API 啟動與中介軟體 (Middleware) 管線

所有的外部流量皆由 `Housekeeper.WebApi` 進入。在 `Program.cs` 中，系統配置了嚴謹的管道（Pipeline）順序，用以實現可觀測性、追蹤性、安全性與錯誤處理的無縫結合。

### 請求處理生命週期 (Request Middleware Pipeline)

下圖展示了 HTTP 請求進入系統後的完整處理流程與中介軟體鏈：

```mermaid
sequenceDiagram
    autonumber
    actor Client as 外部用戶端
    participant Web as UseCorrelationId
    participant Sentry as SentryMiddleware
    participant TraceTag as SetTracingActivityTagMiddleware
    participant HttpLog as HttpContextLogMiddleware
    participant Routing as UseRouting
    participant FormatEx as FormatExceptionMiddleware
    participant Auth as UseAuthorization (Auth Handlers)
    participant Ctrl as MapControllers (FormatResponseFilter)
    
    Client->>Web: 發送 HTTP 請求
    Note over Web: 1. 建立或解析 Correlation ID<br/>寫入 Response Header
    Web->>Sentry: 傳遞
    Note over Sentry: 2. 配置 Sentry Scope Tag<br/>綁定 x-correlation-id
    Sentry->>TraceTag: 傳遞
    Note over TraceTag: 3. 設定 OpenTelemetry Activity Tag<br/>注入 x-correlation-id
    TraceTag->>HttpLog: 傳遞
    Note over HttpLog: 4. logger.BeginScope() 注入<br/>IP, Path, Method, Headers
    HttpLog->>Routing: 進入路由
    Routing->>FormatEx: 傳遞
    Note over FormatEx: 5. 註冊全域異常處理範疇
    FormatEx->>Auth: 傳遞
    Note over Auth: 6. 認證與授權驗證<br/>(Cookie / AppAdmin API Token)
    Auth->>Ctrl: 路由匹配成功
    Note over Ctrl: 7. 進入 Controller 執行<br/>(成功後由 ResultFilter 格式化)
    Ctrl-->>Client: 回傳 JSON 結果 (KingnetResponse)
```

### 關鍵中介軟體功能解析

1.  **`UseCorrelationId`**：註冊並解析跨系統的唯一關聯識別碼 `CorrelationId`。如果傳入的 Header 包含它，則繼續沿用，否則產生新的 UUID，並在回應的 Header 中回傳，確保請求能跨系統追蹤。
2.  **`SentryMiddleware`**：設定 Sentry 上報錯誤時的 Scope。將當前請求的 `CorrelationId` 綁定為 Tag，以利於在 Sentry 平台上利用 CorrelationId 聚合分析。
3.  **`SetTracingActivityTagMiddleware`**：將 `CorrelationId` 注入到當前 OpenTelemetry 的 `Activity.Current` 中，其 Tag 名稱為 `x-correlation-id`。這使得 OpenTelemetry 的 Trace Span 能與日誌、Sentry 錯誤完全關聯。
4.  **`HttpContextLogMiddleware`**：利用 Serilog 的 `logger.BeginScope` 建立日誌範疇。將用戶的真實 IP Address、路徑 (Path)、HTTP 方法 (Method) 與特定的 Headers (如 x-forwarded-for, User-Agent) 封裝至 Scope 內。這使得在此請求生命週期內產生的所有日誌，都會自動帶有這些結構化欄位。
5.  **`FormatExceptionMiddleware`**：全域異常捕獲中介軟體。利用 ASP.NET Core 的 `IExceptionHandlerFeature` 攔截所有未處理的例外（包括資料庫錯誤、取消請求、自訂商業例外等），將其轉化為標準的錯誤回應格式。
6.  **`CustomControllerFeatureProvider`**：由於本專案的 Controller 實作為了避免 CA1062 警告而改為 `internal`，系統在 `Program.cs` 註冊了此 Provider，以允許 ASP.NET Core 正常載入 `internal` 的 Controller。

---

## 3. 認證與授權機制 (Authentication & Authorization)

本專案採用自訂的 ASP.NET Core 認證機制，主要區分為兩種認證 Scheme，並透過自訂的 `AuthenticationHandler` 實作：

```mermaid
classDiagram
    class AuthenticationHandler {
        <<Abstract>>
        #HandleAuthenticateAsync() Task~AuthenticateResult~
    }
    class AppAdminAuthenticationHandler {
        -IAdminAppCommunityToken _communityToken
        -TokenSettingsOptions _tokenSettingsOptions
        #HandleAuthenticateAsync() Task~AuthenticateResult~
        -DecryptTokenAsync() Task~LoginInfoClaimsIdentity~
        -IsTimeout() bool
    }
    class WebCookieAuthenticationHandler {
        #HandleAuthenticateAsync() Task~AuthenticateResult~
    }
    
    AuthenticationHandler <|-- AppAdminAuthenticationHandler
    AuthenticationHandler <|-- WebCookieAuthenticationHandler
```

### AppAdmin API Token 認證 (`AppAdminAuthenticationHandler`)

*   **認證來源**：讀取 HTTP Request Header 中的 `Authorization`。
*   **解密與驗證**：透過注入的 `IAdminAppCommunityToken` 反序列化並解密 token，提取出 `tokenInfo` (包含 `CommunityAdminId`, `ComId`, `AdminName`, `AuthorizationId`, `LonginDate`)。
*   **逾期檢查 (`IsTimeout`)**：將 `LonginDate` 加上設定檔中的 `TokenTimeoutInMinutes`，與台北時間（UTC+8）比對是否逾期。若逾期則直接拋出 `TokenExpiredException`。
*   **身分識別建立**：驗證成功後，建立 `LoginInfoClaimsIdentity`（繼承自 `ClaimsIdentity`），並將其封裝為 `AuthenticationTicket` 回傳。

### WebCookie 認證 (`WebCookieAuthenticationHandler`)

*   **認證來源**：主要用於前端網頁的 Cookie 認證。
*   **身分識別建立**：解密 Cookie 內的用戶資訊並轉換為系統內的 `ClaimsPrincipal` 身分。

---

## 4. CQRS Pipeline 與中介者行為 (MediatR Behaviors)

系統所有的商業邏輯用例（Use Case）都實作為 MediatR 的 Request Handler。在 `Housekeeper.Application` 註冊時，MediatR 管線被配置了兩個關鍵的行為（IPipelineBehavior），由外向內依序執行：

```mermaid
graph TD
    Request[HTTP Request] --> mediatR[MediatR Send]
    mediatR --> Behavior1[RequestLoggingAndTracingBehavior]
    Behavior1 --> Behavior2[RequestValidationBehavior]
    Behavior2 --> Handler[Actual MediatR Handler]
    Handler --> DB[(MySQL / Redis)]
    
    subgraph Logging & Tracing Behavior
        Behavior1 -- 開始時 --> LogStart[Log Message: Processing]
        Behavior1 -- 開始時 --> ActivityStart[StartActivity: MediatR RequestName]
        Behavior1 -- 結束時 --> LogEnd[Log Message: Completed]
        Behavior1 -- 異常時 --> LogException[Log Exception & Set Activity Error Tag]
    end

    subgraph Validation Behavior
        Behavior2 -- 檢查 --> FluentValidation{FluentValidation}
        FluentValidation -- 驗證失敗 --> ThrowBadRequest[Throw BadRequestException]
    end
```

### 1. `RequestLoggingAndTracingBehavior<TRequest, TResponse>`

負責處理每個 Application Request 的日誌記錄與追蹤：
*   **開始追蹤**：藉由注入的 `ActivitySource` 啟動一個名為 `MediatR {RequestName}` 的 Activity，並自動注入命名空間、請求名稱與類型作為 Activity Tag。
*   **開始日誌**：使用 `.NET LoggerMessage` Source Generator 寫入 `Processing` 資訊。
*   **異常處理**：在 `try-catch` 區塊中，捕獲特定例外並設定 Activity 狀態為 Error，附加 Activity Event（如 `mysql protocol exception error`, `operation canceled exception error` 等），並記錄對應日誌後再次將例外拋出（交由外層 Web 處理）。
*   **結束日誌**：執行成功後，標記 Activity 完成並寫入 `Completed` 日誌。

### 2. `RequestValidationBehavior<TRequest, TResponse>`

負責進行自動化的參數驗證：
*   **掃描驗證器**：使用 FluentValidation，自動掃描 Assembly 中所有繼承自 `AbstractValidator<TRequest>` 的驗證器。
*   **執行驗證**：若存在對應驗證器，則對傳入的 `request` 執行驗證。
*   **拋出異常**：若驗證失敗（`failures.Count != 0`），則**直接拋出** `BadRequestException`，並攜帶第一個驗證錯誤的訊息與對應欄位名稱。

---

## 5. 全域異常處理與錯誤碼設計 (Error & Exception Handling)

本專案採用統一的例外處理與明確的錯誤碼分級設計。

### 自訂例外體系

所有系統預期的業務邏輯錯誤皆應繼承自 **`BaseException`**：
```csharp
public abstract class BaseException(string? errorMessage, ErrorCode errorCode, object? errorData = null, Exception? innerException = null) 
    : Exception(errorMessage, innerException)
{
    public object? ErrorData { get; } = errorData;
    public ErrorCode ErrorCode { get; } = errorCode;
}
```
自訂例外如 `BadRequestException`、`DbNotFoundException`、`UnauthorizedException`、`TokenExpiredException` 等皆衍生自此。

### 6 位數錯誤碼 (`ErrorCode`) 與 HTTP 狀態碼對應

系統設計了 6 位數的 Enum `ErrorCode`（例如 `InputValidationError = 400001`, `InternalServerError = 500000`）。
其前 3 位數完美對應到 RFC 標準的 HTTP Status Code。在全域異常中介軟體 `FormatExceptionMiddleware` 回傳時，會依此公式動態計算 HTTP Status Code：

$$\text{HTTP Status Code} = \frac{\text{ErrorCode}}{1000}$$

*   例如：`400001` (InputValidationError) / 1000 = `400` (Bad Request)
*   例如：`401001` (InvalidSignature) / 1000 = `401` (Unauthorized)
*   例如：`500001` (DbError) / 1000 = `500` (Internal Server Error)

### `FormatExceptionMiddleware` 全域分流攔截

此中介軟體會攔截以下類型的例外並進行標準化包裝，保護系統內部敏感資訊不外洩：

| 例外類型 | 處理邏輯 | 對應 ErrorCode | 回傳 HTTP Status |
| :--- | :--- | :--- | :--- |
| **`BaseException`** (自訂業務例外) | 提取 `ErrorCode` 與商業錯誤訊息，回傳 `ErrorData` | 依自訂例外定義 | `ErrorCode / 1000` |
| **`MySqlException`** | 隱藏真實 SQL 語句，回傳「發生未知錯誤」，並記錄 Error Log | `DbError` (500001) | `500` |
| **`MySqlProtocolException`** | 攔截資料庫連線或通訊協議異常，回傳「發生未知錯誤」，記錄 Log | `DbError` (500001) | `500` |
| **`OperationCanceledException`** | 處理前端或用戶取消請求，回傳「The operation was canceled.」，記錄 Warning Log | `OperationCanceledException` (500004) | `500` |
| **`WebException`** (外部連線異常) | 反序列化外部系統的回應，轉換並記錄 Log，回傳「伺服器連線發生錯誤」 | `ExternalResourceError` (500003) | 依外部回應狀態碼 |
| **`BadHttpRequestException`** | 例如檔案過大 (413 Payload Too Large) | `FileSizeTooLarge` (400003) | `413` |
| 其他未預期 Exception | 非 Production 環境回傳詳細 StackTrace；Production 環境僅回傳「發生未知錯誤」，並記錄 Error Log | `InternalServerError` (500000) | `500` |

---

## 6. 統一 API 回應格式 (Response Formatting)

為了確保 API 用戶端（前端或其他微服務）能以一致的方式解析回應，系統使用了 **`FormatResponseFilterAttribute`**（一個 ASP.NET Core `ResultFilterAttribute`）與 **`FormatExceptionMiddleware`**，將所有成功與失敗的回應強制格式化為 `KingnetResponse` 結構。

### 成功回應格式 (`Status = 1`)

當 Controller 成功執行並回傳資料時，`FormatResponseFilterAttribute` 會將其包裝：
```json
{
  "Status": 1,
  "Data": {
    // 實際 API 回傳的資料內容
  }
}
```
*註：若 API 標記了 `IgnoreFormatResponseFilterAttribute`，則會繞過此格式化（例如導出 Excel 檔案、Prometheus /metrics 等）。*

### 失敗回應格式 (`Status = 0` 或 `-1`)

當系統拋出例外時，由 `FormatExceptionMiddleware` 捕獲並格式化：
```json
{
  "Status": 0, // 0: 預期性錯誤 (Error), -1: 非預期性錯誤 (Unexpected)
  "ErrorMessage": {
    "Code": 400001, // 6 位數錯誤碼
    "Description": "手機號碼格式不正確", // 提供給用戶的描述
    "DeveloperMessage": "StackTrace... (僅在非 Production 環境顯示)"
  },
  "Data": null // 額外的錯誤資料 (例如欄位驗證詳細清單)
}
```

---

## 7. 系統可觀測性 (Observability) - Log & Trace

系統極度重視監控與可觀測性，將日誌（Logs）、追蹤（Traces）與指標（Metrics）透過一個全域的 `CorrelationId` 進行深度串接。

```mermaid
graph LR
    CorrelationID[Correlation ID Header] --> Trace[OpenTelemetry Trace Span]
    CorrelationID --> Log[Serilog Structured Logs]
    CorrelationID --> Sentry[Sentry Issues]
    
    Trace -. 關聯 .- Log
    Log -. 關聯 .- Sentry
```

### 1. 結構化日誌 (Serilog)

*   **輸出端點 (Sinks)**：
    *   `Console`：開發環境輸出 `Information` 等級，非開發環境僅輸出 `Error` 等級以提升效能。
    *   `Seq`：集中式日誌管理平台，完整收集所有環境的 Debug 以上日誌。
    *   `Sentry`：僅在 **Staging** 與 **Production** 環境啟用。只收集 `Error` 以上等級的異常日誌，並自動排除開發環境的雜訊。
*   **豐富屬性 (Enrichers)**：自動附加 `EnvironmentName`, `Hostname`, `ApplicationName`, `BuildNumber`, `RuntimeId`, `ApplicationStartAt`，以及透過 `WithCorrelationIdHeader` 附加的 `CorrelationId`。
*   **高效能 Log 寫法**：系統底層（如 `ApplicationLoggingExtensions`、`FormatExceptionMiddlewareLoggingExtensions`）皆使用 .NET Source Generator 的 `[LoggerMessage]` 語法。此機制能避免日誌參數的 Boxing 與字串格式化開銷，是 C# 高效能日誌的最佳實踐。

### 2. 分散式追蹤 (OpenTelemetry Trace)

*   **匯出協定**：使用 OTLP (OpenTelemetry Protocol) gRPC 協定，將追蹤資料匯出至集中的 OTel Collector。
*   **追蹤來源 (Sources)**：
    *   `"Housekeeper"`：自訂的追蹤來源（由 MediatR Pipeline Behavior 與 Queue 自動開啟 Span）。
    *   `"MySqlConnector"`：自動收集 MySQL 的查詢效能與 SQL 語句 Trace。
    *   MassTransit (`DiagnosticHeaders.DefaultListenerName`)：自動追蹤 RabbitMQ 訊息的發送與消費流程。
*   **過濾機制**：僅追蹤 `/api` 開頭的請求，自動過濾掉健康檢查（`/live`, `/health`）與 Prometheus 指標（`/metrics`）等高頻且無業務意義的流量。

### 3. 指標 (Prometheus Metrics)

*   **收集管道**：透過 `app.UseHttpMetrics()` 收集 HTTP 請求持續時間、次數等指標。
*   **安全性保護**：公開的 `/metrics` 端點被限制為僅能透過 Kubernetes 叢集內部的主機埠 **`10254`** (`app.MapMetrics().RequireHost("*:10254")`) 存取，嚴禁對外公開暴露。

---

## 8. 其他關鍵架構特點

### 1. 異步訊息佇列 (MassTransit & RabbitMQ)

*   **架構角色**：處理系統間的解耦與異步事件通訊。
*   **名稱格式化**：在 `Program.cs` 中配置了自訂的 Endpoint 與 Entity 命名格式：
    *   Endpoint：`${ServiceClusterNames.HousekeeperCorePrefix}_${EnvironmentName}_${ConsumerName}`
    *   Entity：`${ServiceClusterNames.HousekeeperCorePrefix}_${EnvironmentName}_${MessageName}`
    *   這確保了在同一個 RabbitMQ 叢集中，不同環境（Development, Staging, Production）的訊息佇列與交換機（Exchanges）絕對不會相互碰撞或干擾。

### 2. 優雅停止機制 (Graceful Shutdown)

*   在 **Production** 環境下，為了避免容器重啟或滾動更新時，負載均衡器（Load Balancer, 如 K8s Ingress）尚未更新路由而導致新請求仍送往即將停止的容器，系統特別配置了優雅停止延遲：
    *   `builder.WebHost.UseShutdownTimeout(TimeSpan.FromSeconds(65))`
    *   `app.Lifetime.ApplicationStopping.Register(() => Thread.Sleep(TimeSpan.FromSeconds(60)))`
    *   這能確保容器在收到停止訊號後，先等待 60 秒讓 LB 移出路由，再優雅地中斷與處理剩餘請求。

### 3. 健康檢查 (Health Checks)

*   **`/live` (Liveness)**：僅檢查應用程式自身是否存活（Self Check），回傳 200 或 503。
*   **`/health` (Readiness)**：深度檢查系統的所有外部依賴，包含 MySQL 實體資料庫連線、Redis 快取伺服器狀態。若有輕微退化回傳 429，嚴重故障回傳 503。
