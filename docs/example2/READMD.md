# ServiceCluster-Housekeeper.Core

採用 **Clean Architecture + DDD + CQRS** 的 .NET 10 微服務，對外提供「社區序號（Community Serial Number, 簡稱 CommunitSN）」HTTP API。

依賴方向嚴格由外向內：`WebApi → Application → Domain ← Infrastructure`，Domain 不依賴任何外部框架。

`Housekeeper.WebApi` 在系統中扮演 **API Gateway**（對外溝通介接層）：所有外部來源（前端 / 其他服務 / 排程）的 HTTP 請求都由它入站，集中處理路由、API Versioning、認證 / 授權、CorrelationId、序列化與錯誤包裝，再轉發到 Application 層的 CQRS handler；對外服務協定的變動原則上只動此層，不影響 Domain / Application。

> 完整開發守則請見 [`CLAUDE.md`](./CLAUDE.md)。

---

## 專案目錄結構

```text
ServiceCluster-Housekeeper.Core
├── src
│   ├── Housekeeper.SharedKernel       ← 跨層共用：Result / ErrorMessage、Entity / Enumeration、Json、共用例外
│   │   ├── Domain
│   │   ├── Exceptions
│   │   ├── Extensions
│   │   ├── Json
│   │   └── ValueObjects
│   ├── Housekeeper.Domain             ← 領域模型（CommunitSN 聚合）、規則策略、Repository 介面
│   │   ├── Events
│   │   ├── Repos
│   │   └── ValueObjects
│   ├── Housekeeper.Application        ← Use Case 層（CQRS Handler + Abstractions）
│   │   ├── Abstractions
│   │   │   ├── ApiClients
│   │   │   ├── Behaviors              ← Validation / Logging / Tracing decorator
│   │   │   ├── Contexts
│   │   │   ├── Logging
│   │   │   ├── Messaging              ← IQueryHandler / ICommandHandler
│   │   │   └── Utensils
│   │   └── DependencyInjection
│   ├── Housekeeper.Infrastructure     ← EF Core / Redis / RabbitMQ / 外部 API / 安全
│   │   ├── ApiClients
│   │   ├── CommunitySN
│   │   ├── CorrelationId
│   │   ├── DependencyInjection
│   │   ├── InternalAuthZs
│   │   ├── Logging
│   │   ├── MySqlClient
│   │   ├── RabbitMQClient
│   │   ├── RedisClient
│   │   ├── Repos
│   │   ├── Security
│   │   └── Utensils
│   └── Housekeeper.WebApi             ← ASP.NET Core 進入點（Controller 僅做請求轉發）
│       ├── Authentication
│       ├── Authorization
│       ├── Consumes
│       ├── Controllers
│       ├── Extensions
│       ├── Filter
│       ├── Logging
│       ├── Middlewares
│       ├── Models
│       └── Swagger
└── tests
    ├── Housekeeper.SharedKernelTests
    ├── Housekeeper.SharedKernelBenchmarks
    ├── Housekeeper.ApplicationTests
    ├── Housekeeper.InfrastructureTests
    └── Housekeeper.WebApiTests
```

---

## 模組職責

### Housekeeper.SharedKernel

跨層共用核心：`Result` / `ErrorMessage`、`Entity` / `Enumeration` 基底、`JsonOptionsProvider`（System.Text.Json 統一設定）、共用例外與擴充方法。

### Housekeeper.Domain

領域層，包含 `CommunitSN` 聚合、`CommunitSNType` Enumeration、`CommunitSNRule` 規則策略、Repository 介面與領域例外。**不依賴任何外部框架**。

### Housekeeper.Application

Use Case 層。所有用例皆為 CQRS Handler，介面定義於 `Abstractions/Messaging`：

- `IQueryHandler<TQuery, TResponse>`
- `ICommandHandler<TCommand>` / `ICommandHandler<TCommand, TResponse>`

對外資源（DB、認證、時鐘、分散式鎖、Logging、Messaging）一律以 `Abstractions/*` 抽象表達。`AddApplication()` 透過 **Scrutor** 自動掃描 Handler，並依序套上三層 decorator（執行順序由外到內）：

```
Tracing → Logging → Validation → Handler
```

FluentValidation 的 `AbstractValidator<T>` 由 `AddValidatorsFromAssembly(..., includeInternalTypes: true)` 自動註冊（Handler 與 Validator 多為 `internal`）。

### Housekeeper.Infrastructure

實作 Application 的所有抽象：

- **EF Core (Pomelo MySQL)** — `HousekeeperContext` + `IUnitOfWork`
- **Redis** — `StackExchange.Redis` + `RedisDistributedLock`
- **時鐘** — `SystemClock` / `TaipeiClock`
- **序號** — `SerialNumberFormatter`、`CommunitSNGeneratorService`
- **認證** — API Key handler、CorrelationId provider
- **外部 API** — 強型別 HttpClient

### Housekeeper.WebApi（對外溝通介接層 / API Gateway）

ASP.NET Core 進入點，定位類似 **API Gateway**，是系統面向外部世界的唯一通道。職責固定在「介接」這一層：

- **協定轉接**：HTTP 路由、`api/v{version:apiVersion}/[controller]` 版本化、Model Binding、`IResult` 序列化。
- **橫切關注**：Authentication（ApiKey）、Authorization、CorrelationId、Logging、Exception 包裝、Swagger / OpenAPI 對外文件。
- **訊息入站**：MassTransit `Consumes/*` 也託管於此（從 RabbitMQ 進來的事件也視為「外部來源」）。

Controller 一律 `[FromServices]` 注入對應 Handler、轉發請求、呼叫 `result.ToIResult()` 回傳，**不放任何商業邏輯**；商業規則應落在 `Application` / `Domain`。對外服務協定（API 路徑、版本、認證頭、回傳格式）的變動原則上只動這一層。

---

## 序號產生器管線（核心業務）

`ICommunitSNGeneratorService` 由 Infrastructure 透過 Scrutor `Decorate` 串成多層管線（由外到內）：

```
SemaphoreSlim → Polly Policy → Redis DistributedLock → CommunitSNGeneratorService (EF Core Transaction)
```

語義：

1. **SemaphoreSlim** — 擋同 process 併發。
2. **Polly Policy** — 套用重試 / 熔斷策略。
3. **Redis DistributedLock** — 跨 process 序列化。
4. **EF Core Transaction** — 讀號 → 跨月則 `Initialize` → `IncrementCount` → `UpdateAsync` → `SaveChanges` → `Commit`。

修改任一層都需意識到「外層假設內層 thread-safe + idempotent-ish」。

---

## 技術棧

| 類別 | 技術 |
| --- | --- |
| 開發語言 | C# (.NET 10) |
| 架構模式 | Clean Architecture、DDD、CQRS、Result Pattern |
| 資料存取 | Entity Framework Core (Pomelo MySQL)、Unit of Work、Dapper、EF Core InMemory（測試用） |
| 訊息佇列 / 事件 | RabbitMQ、MassTransit |
| 快取 | StackExchange.Redis、FusionCache（含 Redis Backplane）、ZiggyCreatures.FusionCache.Serialization.SystemTextJson |
| 認證授權 | ApiKey Authentication、InternalAuthZ、Google.Apis.Auth (OAuth2) |
| 雲端儲存 | Google.Cloud.Storage.V1 |
| 序列化 / JSON | System.Text.Json（`SharedKernel.Json` 集中設定）、JsonPatch.Net |
| 驗證 / 映射 | FluentValidation、Mapster |
| API / 文件 | ASP.NET Core Web API、Swashbuckle (Swagger / SwaggerUI / Annotations)、Asp.Versioning.Mvc.ApiExplorer |
| 文件處理 | MiniExcel |
| 可觀測性 / 日誌 | OpenTelemetry（OTLP / Prometheus）、Prometheus-net、Serilog（Seq、CorrelationId、TraceIdentifier、Exceptions）、Sentry |
| 韌性 / 健康檢查 | Polly（Retry、Circuit Breaker）、HealthChecks（Redis / RabbitMQ / MySQL / EF Core） |
| 測試 / Mock | xUnit v3、NSubstitute、RichardSzalay.MockHttp、Coverlet、BenchmarkDotNet |
| DI / 框架 | Scrutor、Kingnet.Framework（DI / ASP.NET Core / UnitOfWorks）、SequentialGuid、TimeZoneConverter、System.Linq.Async |

---

## 常用指令

方案檔為 `ServiceCluster-Housekeeper.Core.slnx`（新版 XML 方案格式，需 .NET 10 SDK）。

```bash
# 還原與建置
dotnet restore ServiceCluster-Housekeeper.Core.slnx --configfile nuget.config
dotnet build  ServiceCluster-Housekeeper.Core.slnx -c Release --no-restore

# 全部測試
dotnet test ServiceCluster-Housekeeper.Core.slnx -c Release --no-build

# 單一測試專案
dotnet test tests/Housekeeper.ApplicationTests/Housekeeper.ApplicationTests.csproj

# 以 FullyQualifiedName 或 DisplayName 過濾單一測試
dotnet test --filter "FullyQualifiedName~CommunitSNGeneratorServiceTests"
dotnet test --filter "DisplayName~成功取得下一個序號"

# 效能基準
dotnet run -c Release --project tests/Housekeeper.SharedKernelBenchmarks

# 本機啟動 Web API
dotnet run --project src/Housekeeper.WebApi/Housekeeper.WebApi.csproj

# Docker 映像（CI 使用此 Dockerfile）
docker build -t housekeeper-core .
```

CI（`ci-build-and-test.yaml` + `ci-pipeline.yaml`）於 Azure DevOps 上以 .NET 10 SDK 執行，覆蓋率排除 `*Tests.dll`、`Program.cs`、`*.g.cs`、`*.generated.cs` 與標註 `[ExcludeFromCodeCoverage]` 的型別。

---

## API 版本管理

以 `Asp.Versioning.Mvc` 套件支援 URL Segment 版本控制（例：`/api/v1/communitsn`），並由 `ApiExplorer` 為 Swagger 產生分版文件。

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

Swagger UI 僅於 **Development** 與 **Staging** 啟用（路徑 `/swagger`）。

---

## 可觀測性

- **Serilog** → Console + Seq + Sentry（Sentry 僅 Staging / Production 上拋）；Log 自動附帶 `EnvironmentName`、`Hostname`、`ApplicationName`、`BuildNumber`、`CorrelationId`、`TraceIdentifier` 等欄位。
- **OpenTelemetry Tracing** → OTLP/gRPC；ActivitySource 名 `Housekeeper`（含 EF Core、HttpClient、AspNetCore，僅 `/api*` 路徑會被追蹤）。
- **Prometheus Metrics** → `app.MapMetrics().RequireHost("*:10254")`，僅供叢集內部存取。
- **Health Checks** → `/live`（self only）、`/health`（含 MySQL DbContext + Redis），Degraded 回 `429`、Unhealthy 回 `503`。

---

## 設定與機敏資訊

- `appsettings.{Environment}.json` 為各環境設定；機敏值（Seq ApiKey、Sentry DSN、ApiKey、ConnectionStrings）以環境變數覆寫，**不應提交**。
- `nuget.config` 內含內部 Azure DevOps `ProjectTemplate` feed 認證資訊，雖已 commit 進版控但仍視為敏感資料，**禁止外流**。
- `kingnetcare-0917a65e7e2e.json` 為 Google 服務帳號憑證（供 `GoogleCloudStorageUtil` / `GoogleCredentialProvider` 使用），同樣禁止貼到對話 / PR 中。
- Redis instance name 前綴由 `ServiceClusterNames.HousekeeperCorePrefix`（常數值 `"ServiceCluster-Housekeeper.Core"`）+ 環境名組成，跨環境不會撞 key。

---

## 開發協作規範

完整協作守則請見：

- [`CLAUDE.md`](./CLAUDE.md) — Claude Code 工作指引（語言、計畫、CQRS pipeline、測試、Commit 規則等）。
- [`.claude/skills/unit-testing/SKILL.md`](./.claude/skills/unit-testing/SKILL.md) — 單元測試規範（xUnit + NSubstitute、3A、DisplayName、`_sut` / `_fakeXxx` 命名）。
- [`.claude/skills/unit-integration-testing/SKILL.md`](./.claude/skills/unit-integration-testing/SKILL.md) — Controller 級薄整合測試規範。
- [`.claude/skills/database-schema/SKILL.md`](./.claude/skills/database-schema/SKILL.md) — 資料表說明文件撰寫規範。
- [`.claude/skills/product-requirement-document/SKILL.md`](./.claude/skills/product-requirement-document/SKILL.md) — PRD 撰寫規範。
- [`.azuredevops/pull_request_template/pull_request_template.md`](./.azuredevops/pull_request_template/pull_request_template.md) — PR 模板。

---

## 版本

- .NET 10
- 專案初版完成日：2025-12-22
