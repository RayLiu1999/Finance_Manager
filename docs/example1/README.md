# ServiceCluster-Housekeeper.CommunitySN

`ServiceCluster-Housekeeper.CommunitySN` 是一個 **社區序號服務**，採用 **DDD + Clean Architecture** 並結合 **CQRS** 實現命令與查詢分離。

## 專案目錄結構

```text
ServiceCluster-Housekeeper.CommunitySN
├── src
│   ├── Housekeeper.Application
│   │   ├── Abstractions
│   │   │   ├── Authentications
│   │   │   ├── Behaviors
│   │   │   ├── Database
│   │   │   ├── DistributedLock
│   │   │   ├── Logging
│   │   │   ├── Messaging
│   │   │   ├── Time
│   │   │   └── Utensils
│   │   ├── CommunitSNs
│   │   └── DependencyInjection
│   ├── Housekeeper.Domain
│   │   └── CommunitSNs
│   │       ├── Errors
│   │       ├── Extensions
│   │       ├── Policies
│   │       ├── Repositories
│   │       ├── Services
│   │       └── ValueObjects
│   ├── Housekeeper.Infrastructure
│   │   ├── Authentications
│   │   ├── CommunitSNs
│   │   ├── CorrelationId
│   │   ├── Database
│   │   ├── DependencyInjection
│   │   ├── DistributedLock
│   │   ├── Logging
│   │   ├── RedisClient
│   │   ├── Security
│   │   ├── Time
│   │   └── Utensils
│   ├── Housekeeper.SharedKernel
│   │   ├── Domain
│   │   ├── Exceptions
│   │   ├── Extensions
│   │   ├── Json
│   │   ├── Results
│   │   └── ValueObjects
│   └── Housekeeper.WebApi
│       ├── Authentication
│       ├── Controllers
│       ├── Extensions
│       └── Middlewares
├── tests
│   ├── Housekeeper.ApplicationTests
│   ├── Housekeeper.DomainTests
│   ├── Housekeeper.InfrastructureTests
│   ├── Housekeeper.IntegrationTests
│   └── Housekeeper.WebApiTests
```

> Solution 檔為 `ServiceCluster-Housekeeper.CommunitySN.slnx`，所有 `dotnet` 指令以此為入口。

---

## 常用指令

```bash
# 還原與建置
dotnet restore ServiceCluster-Housekeeper.CommunitySN.slnx --configfile nuget.config
dotnet build  ServiceCluster-Housekeeper.CommunitySN.slnx -c Release --no-restore

# 跑全部測試（CI 等價於此）
dotnet test ServiceCluster-Housekeeper.CommunitySN.slnx -c Release --no-build

# 跑單一測試專案
dotnet test tests/Housekeeper.ApplicationTests/Housekeeper.ApplicationTests.csproj
dotnet test tests/Housekeeper.WebApiTests/Housekeeper.WebApiTests.csproj

# 跑單一測試方法 / 類別（FullyQualifiedName 過濾）
dotnet test --filter "FullyQualifiedName~CommunitSNGetNextBySNHandlerTests"
dotnet test --filter "FullyQualifiedName=Namespace.ClassName.MethodName"

# 啟動 Web API（Swagger 僅 Development / Staging 開啟，路徑 /swagger）
dotnet run --project src/Housekeeper.WebApi/Housekeeper.WebApi.csproj

# Docker 映像（CI 使用此 Dockerfile）
docker build -t housekeeper-communitysn .
```

CI 走 Azure DevOps（`ci-build-and-test.yaml` + `ci-pipeline.yaml`），目標 SDK 為 **.NET 10**，覆蓋率排除 `*Tests.dll`、`Program.cs`、generated code 及標註 `[ExcludeFromCodeCoverage]` 的型別。

---

# 模組說明

## Housekeeper.SharedKernel

提供 **跨模組共用核心資源**，用於標準化工具、基礎元件與共用邏輯。

**Domain**

* 共用領域基底類別，例如 Entity、AggregateRoot。
* 提供跨模組一致的領域設計基礎。

**Exceptions**

* 系統共用例外類型。
* 統一錯誤處理與錯誤碼定義。

**Extensions**

* 擴充方法，例如字串、集合、日期等通用操作。

**Json**

* JSON 序列化與反序列化設定封裝。
* 統一序列化格式與命名策略。

**Results**

* 操作結果封裝，例如：

  * `Result`
  * `PagedResult`
  * `ErrorResult`

**ValueObjects**

* 共用不可變值物件（Value Object）。
* 用於封裝商業概念（如 ID、狀態、型別）。

---

## Housekeeper.Domain

系統核心 **領域模型與業務邏輯層**，負責封裝 CommunitSN 業務規則。

**CommunitSNs**

* 社區（Community SN）相關領域模型與邏輯。
* 包含核心業務規則與狀態轉換。

> **說明**：
> Domain 層僅負責「業務邏輯與規則」，不依賴 Infrastructure 或外部系統。

---

## Housekeeper.Application

應用層，負責 **Use Case 與流程協調**，串接 Domain 與 Infrastructure。

### Abstractions（抽象定義）

* **Authentications**

  * 認證與授權相關介面。

* **Behaviors**

  * Pipeline / Middleware 行為（如 Logging、Validation、Transaction）。

* **Database**

  * 資料庫存取抽象（Repository / DbContext 介面）。

* **DistributedLock**

  * 分散式鎖機制抽象（避免併發問題）。

* **Logging**

  * 日誌記錄介面定義。

* **Messaging**

  * 訊息與事件機制（如 Pub/Sub、Queue）。

* **Time**

  * 時間提供者抽象（方便測試與統一時間來源）。

* **Utensils**

  * 應用層通用工具介面。

---

### 業務模組

**CommunitSNs**

* 社區相關 Use Case。
* 負責協調 Domain 與外部資源（例如 API、DB）。

---

### DependencyInjection

* Application 層 DI 註冊。
* 統一註冊 Use Case、Behaviors、服務等。

> **說明**：
> Application 不直接依賴具體實作，所有外部操作皆透過 Abstractions。

---

## Housekeeper.Infrastructure

基礎設施層，實作 **Application 層所定義的抽象**，負責外部資源整合。

**Authentications**

* 認證與授權實作（JWT、Token 驗證等）。

**CommunitSNs**

* 社區相關資料存取或外部 API 實作。

**CorrelationId**

* 請求追蹤機制。
* 支援分散式系統追蹤（Trace / Logging）。

**Database**

* 資料庫存取（EF Core / Repository）。
* Entity Mapping、Migration 等。

**DependencyInjection**

* Infrastructure 層 DI 註冊。

**DistributedLock**

* 分散式鎖實作（例如 Redis Lock）。

**Logging**

* 日誌實作（如 Serilog、OpenTelemetry）。

**RedisClient**

* Redis 快取與資料操作。

**Security**

* 加密、簽章、安全相關實作。

**Time**

* 時間服務實作（對應 Application 的 Time abstraction）。

**Utensils**

* 工具類實作（HTTP Helper、Retry、Utility）。

---

## Housekeeper.WebApi

Web API 層，提供 **Community SN 相關 HTTP 服務**：

* 社區資料查詢 API
* 社區相關業務操作 API
* 對外系統整合入口

> **說明**：
> 僅負責：
>
> * Request / Response 處理
> * 呼叫 Application Use Case
> * 不包含業務邏輯

---

## Tests

測試模組，用於確保系統品質與穩定性。

**Housekeeper.ApplicationTests**

* 測試 Use Case 與流程邏輯。
* 驗證 Application 行為是否符合預期。

**Housekeeper.DomainTests**

* 測試領域模型與業務規則。
* 確保 Domain 邏輯正確性。

**Housekeeper.InfrastructureTests**

* 測試基礎設施實作：

  * DB 存取
  * Redis
  * 外部 API

**Housekeeper.IntegrationTests**

* 整合測試（Integration Test）。
* 驗證跨層（API → Application → Infrastructure）流程。

**Housekeeper.WebApiTests**

* 測試 Web API 層元件：
  * `AuthenticationHandler`（如 `ApiKeyAuthenticationHandler`）
  * `AuthorizationHandler`、Middleware、Filter 等
* 直接 `new` 元件 + `InitializeAsync` 注入 `HttpContext`，不啟整個 `WebApplicationFactory`。

---

# 架構亮點

## CQRS Pipeline

`Application/DependencyInjection/ServiceCollectionExtensions.AddApplication()` 透過 Scrutor 掃描所有 handler 並依序套上三層 decorator，**執行順序由外到內**：

1. `TracingDecorator` — 以 OpenTelemetry 開啟 span，失敗時把 `Result` 序列化為 span 屬性。
2. `LoggingDecorator` — 結構化 log，失敗時把整個 `Result` 序列化（透過 `JsonOptionsProvider.Default`）寫進 log。
3. `ValidationDecorator` — FluentValidation；驗證失敗回 `Result.Failure`（不丟例外）。
4. 真正的 Handler。

> 新增 Use Case 不需改 DI：只要在 `Application/<Aggregate>/<UseCase>/` 放 Request / Response / Handler 即可被自動掃進來；對應的 `AbstractValidator<T>` 也會被 `includeInternalTypes: true` 自動註冊。

## 序號產生器管線（核心業務）

`ICommunitSNGeneratorService` 由 Infrastructure 用 Scrutor `Decorate` 串成多層管線，**外到內**：

```text
SemaphoreSlim → Policy (Polly) → DistributedLock (Redis) → CommunitSNGeneratorService (EF Core transaction)
```

意涵：先擋同 process 併發 → 再套重試／熔斷策略 → 再跨 process 用 Redis 分散式鎖序列化 → 最後在 DB transaction 內讀號（跨月則 `Initialize` → `IncrementCount` → `UpdateAsync` → `SaveChanges` → `Commit`）。修改任一層都要意識到外層假設內層是 thread-safe + idempotent-ish。

## Result Pattern 約定

* 成功：`Result.Success(data)`，`Status == 1`、`ErrorMessage == null`。
* 失敗：`Result.Failure<T>(ErrorMessage)`；建構子會驗證「成功不得帶 error，失敗必須帶 error」。
* Controller 一律回 `IResult`，由 `result.ToIResult()` 轉換（見 `Housekeeper.WebApi/Extensions/`）。
* `Result` 與 DI 註冊類別大多標 `[ExcludeFromCodeCoverage]`，新增同類型樣板程式碼也應比照辦理。

## 可觀測性

`Program.cs` 已組好：

* **Serilog**：Console + Seq + Sentry（僅 Staging / Production 上拋 Sentry）。
* **OpenTelemetry**：OTLP gRPC；trace source 名 `"Housekeeper"` + EF Core + HttpClient + AspNetCore，僅 `/api` 路徑追蹤。新增自訂 `ActivitySource` 請使用 `"Housekeeper"` 名稱才會被收集。
* **Prometheus**：`/metrics` 綁定 host port `10254`。
* **HealthChecks**：`/live` 只看 self、`/health` 含 MySQL DbContext + Redis。

---

### 技術棧概述

| 類別            | 技術                                                                        |
| ------------- | ------------------------------------------------------------------------- |
| **開發語言**      | C# (.NET 10+)                                                             |
| **架構模式**      | Clean Architecture, DDD, Result Pattern                                   |
| **資料存取**      | Entity Framework Core, Pomelo MySQL, InMemory DB (測試)                     |
| **快取 / 健康檢查** | Redis HealthChecks                                                        |
| **認證授權**      | 自定義 Authentication / Authorization                                        |
| **序列化**       | System.Text.Json                                                          |
| **驗證 / DI**   | FluentValidation, FluentValidation.DependencyInjectionExtensions, Scrutor |
| **API / 文件**  | ASP.NET Core Web API, Swagger (Swashbuckle), API Versioning               |
| **可觀測性 / 日誌** | OpenTelemetry, Prometheus, Serilog, Seq, Sentry, CorrelationId            |
| **韌性設計**      | Polly (Retry, Circuit Breaker 等)                                          |
| **設定管理**      | Microsoft.Extensions.Options                                              |
| **容器化**       | Docker / Containers Tools                                                 |
| **測試**        | xUnit v3 (`xunit.v3` 3.2.2), NSubstitute, Coverlet, Microsoft.AspNetCore.Mvc.Testing, InMemory DB |

---

## 設定檔說明（appsettings.json）

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*",
  "BuildNumber": "20251231.0001",
  "EnvironmentId": "1",
  "ConnectionStrings": {
    "Redis": "localhost:6379,allowAdmin=true"
  },
  "SeqSettingsOptions": {
    "Url": "https://localhost:5341",
    "ApiKey": "xxxxxxxxxxxxxxxxxxxx"
  },
  "SentrySettingsOptions": {
    "Dsn": "https://localhost/8888888888888888"
  },
  "OtlpSettings": {
    "ExportEndpoint": "http://localhost:4317"
  },
  "ApiKeyAuthenticationOptions": {
    "ApiKey": "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
  }
}
```

**注意事項**

1. 敏感資訊勿提交至公開 Repo
2. 開發/測試/正式環境應使用不同 Key/DSN/Redis
3. Docker 部署需確認 OTLP/Seq/Sentry 網路設定

---

## API 版本管理 (Asp.Versioning.Mvc.ApiExplorer)

**用途**：讓 Swagger / OpenAPI 支援 API 版本分組顯示

**使用條件**：

* 多版本 API (v1 / v2)
* Swagger 文件
* URL 版本控制，例如 `/api/v1/products`

**程式碼設定**

```csharp
builder.Services
    .AddApiVersioning(options =>
    {
        options.DefaultApiVersion = new ApiVersion(1, 0);
        options.AssumeDefaultVersionWhenUnspecified = true;
        options.ReportApiVersions = true;
        options.ApiVersionReader = new UrlSegmentApiVersionReader();
    })
    .AddApiExplorer(options =>
    {
        options.GroupNameFormat = "'v'V";
        options.SubstituteApiVersionInUrl = true;
    });
```

---

## API 認證

* 路由模板固定為 `api/v{version:apiVersion}/[controller]`，預設版本 `v1`，啟用 `UrlSegmentApiVersionReader`。
* 全域以 `ApiKeyAuthentication` scheme 防護；header 名稱由 `CustomHeaderConstants.ApiKeyHeader` 定義，新增 Controller 請加 `[ApiKeyAuthentication]`。
* Swagger annotation（`[SwaggerOperation]` / `[ProducesResponseType]`）為對外文件，新增端點請補齊。

---

## 文件與 SKILL 索引

* [資料表結構索引](./docs/database-schema/README.md)
* [產品需求文件索引](./docs/product-requirement-document/README.md)
* [產品需求文件 SKILL](./.claude/skills/product-requirement-document/SKILL.md)
* [資料表結構 SKILL](./.claude/skills/database-schema/SKILL.md)
* [單元測試 SKILL](./.claude/skills/unit-testing/SKILL.md)
* [整合測試 SKILL](./.claude/skills/unit-integration-testing/SKILL.md)

---

## 版本

* .NET 10
* 專案初版完成：2026-01-14
* 文件最後更新：2026-05-11