---
name: mediatr-pipeline
description: >
  MediatR AOP Pipeline Behaviors: LoggingBehavior, ValidationBehavior (Commands only),
  TransactionBehavior (Commands only), PerformanceBehavior (500ms threshold).
  Registration order in Program.cs. Use when: adding cross-cutting concerns,
  debugging pipeline execution order, implementing AOP behaviors, troubleshooting
  validation not triggering, transaction not wrapping handler.
argument-hint: "Describe the pipeline concern (e.g. 'add caching behavior' or 'fix validation order')"
---

# mediatr-pipeline — MediatR AOP Pipeline Behaviors

> Pipeline Behaviors 是本專案的 AOP 機制，取代傳統 Middleware 對 CQRS 的橫切關注點。
> 每個 Behavior 只做一件事，職責分離。

## Pipeline 執行順序

```
HTTP Request
    ↓
Minimal API Endpoint
    ↓ sender.Send(command)
    ↓
[1] LoggingBehavior        ← 記錄每個 Command/Query 的開始與結束
    ↓
[2] ValidationBehavior     ← 只對 ICommand 執行（Query 預設不驗）
    ↓  FluentValidation 失敗 → 回傳 ValidationError，不進 Handler
[3] TransactionBehavior    ← 只對 ICommand 執行（Query 不需要）
    ↓  BeginTransaction → Handler → Commit（或 Rollback on 失敗）
[4] PerformanceBehavior    ← 計時，超過 500ms 發 Warning
    ↓
[5] Handler                ← 真正的業務邏輯
    ↓
回傳 Result<T>
```

## Behavior 1 — LoggingBehavior

```csharp
// src/PFM.Application/Common/Behaviors/LoggingBehavior.cs
public sealed class LoggingBehavior<TRequest, TResponse>
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : IBaseRequest
{
    private readonly ILogger<LoggingBehavior<TRequest, TResponse>> _logger;

    public LoggingBehavior(ILogger<LoggingBehavior<TRequest, TResponse>> logger)
        => _logger = logger;

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken ct)
    {
        var name = typeof(TRequest).Name;

        _logger.LogInformation("[START] {RequestName} {@Request}", name, request);

        var sw = Stopwatch.StartNew();
        var response = await next();
        sw.Stop();

        _logger.LogInformation("[END] {RequestName} ({ElapsedMs}ms)", name, sw.ElapsedMilliseconds);

        return response;
    }
}
```

## Behavior 2 — ValidationBehavior（只對 ICommand）

```csharp
// src/PFM.Application/Common/Behaviors/ValidationBehavior.cs
public sealed class ValidationBehavior<TRequest, TResponse>
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : ICommand  // ← 只攔截 ICommand，Query 不觸發
{
    private readonly IEnumerable<IValidator<TRequest>> _validators;

    public ValidationBehavior(IEnumerable<IValidator<TRequest>> validators)
        => _validators = validators;

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken ct)
    {
        if (!_validators.Any())
            return await next();

        var context = new ValidationContext<TRequest>(request);

        var failures = _validators
            .Select(v => v.Validate(context))
            .SelectMany(r => r.Errors)
            .Where(f => f != null)
            .ToList();

        if (failures.Count > 0)
        {
            var errors = failures
                .GroupBy(f => f.PropertyName)
                .ToDictionary(
                    g => g.Key,
                    g => g.Select(e => e.ErrorMessage).ToArray());

            // 回傳 ValidationError Result（不 throw）
            throw new ValidationException(failures);
            // 或：return (TResponse)(object)Result.Failure(new ValidationError(errors));
        }

        return await next();
    }
}
```

> **注意**：若使用 `where TRequest : ICommand`，需要同時定義不帶型別參數的 `ICommand` 基底 interface。

## Behavior 3 — TransactionBehavior（只對 ICommand）

```csharp
// src/PFM.Application/Common/Behaviors/TransactionBehavior.cs
public sealed class TransactionBehavior<TRequest, TResponse>
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : ICommand  // ← 只攔截 ICommand
{
    private readonly IUnitOfWork _uow;
    private readonly ILogger<TransactionBehavior<TRequest, TResponse>> _logger;

    public TransactionBehavior(IUnitOfWork uow,
        ILogger<TransactionBehavior<TRequest, TResponse>> logger)
    {
        _uow = uow;
        _logger = logger;
    }

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken ct)
    {
        var requestName = typeof(TRequest).Name;

        // Handler 若呼叫 SaveChangesAsync，Transaction 確保原子性
        await using var transaction = await _uow.BeginTransactionAsync(ct);
        try
        {
            _logger.LogDebug("[Transaction] Begin for {Request}", requestName);

            var response = await next();

            await transaction.CommitAsync(ct);
            _logger.LogDebug("[Transaction] Committed for {Request}", requestName);

            return response;
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync(ct);
            _logger.LogError(ex, "[Transaction] Rolled back for {Request}", requestName);
            throw;
        }
    }
}
```

> **注意**：若 Handler 內部已呼叫 `SaveChangesAsync()`，TransactionBehavior 需確認 `IUnitOfWork` 是否支援巢狀交易（EF Core 的 `Database.BeginTransactionAsync()`）。

## Behavior 4 — PerformanceBehavior

```csharp
// src/PFM.Application/Common/Behaviors/PerformanceBehavior.cs
public sealed class PerformanceBehavior<TRequest, TResponse>
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : IBaseRequest
{
    private readonly ILogger<PerformanceBehavior<TRequest, TResponse>> _logger;
    private const int WarningThresholdMs = 500;

    public PerformanceBehavior(ILogger<PerformanceBehavior<TRequest, TResponse>> logger)
        => _logger = logger;

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        var response = await next();
        sw.Stop();

        if (sw.ElapsedMilliseconds > WarningThresholdMs)
        {
            _logger.LogWarning(
                "[SLOW] {RequestName} took {ElapsedMs}ms (threshold: {Threshold}ms). Request: {@Request}",
                typeof(TRequest).Name,
                sw.ElapsedMilliseconds,
                WarningThresholdMs,
                request);
        }

        return response;
    }
}
```

## 注冊順序（Program.cs）

```csharp
// src/PFM.API/Program.cs
builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssembly(typeof(PlaceTradeCommand).Assembly);

    // 注冊順序決定執行順序（先加的先執行）
    cfg.AddOpenBehavior(typeof(LoggingBehavior<,>));       // [1] 最外層，記錄整體時間
    cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));    // [2] 驗證，失敗直接返回
    cfg.AddOpenBehavior(typeof(TransactionBehavior<,>));   // [3] 交易，包裹 Handler
    cfg.AddOpenBehavior(typeof(PerformanceBehavior<,>));   // [4] 效能計時（在 Transaction 內）
});

// FluentValidation
builder.Services.AddValidatorsFromAssembly(
    typeof(PlaceTradeCommandValidator).Assembly);
```

## 診斷：Behavior 未觸發？

| 問題 | 原因 | 解法 |
|---|---|---|
| ValidationBehavior 沒觸發 | Command 沒有實作 `ICommand` | 確認 record 繼承 `: ICommand<TDto>` |
| Validator 沒執行 | `AddValidatorsFromAssembly` 掃描範圍錯誤 | 確認 Assembly 是 Application 層 |
| Transaction 沒 rollback | Handler 吞掉 Exception | Handler 中用 Result Pattern，TransactionBehavior 靠 exception rollback |
| 效能 log 沒出現 | Log Level 設定 | 確認 appsettings.json 的 Minimum Level 包含 Warning |

## ICommand / IQuery Marker Interface 完整定義

```csharp
// 無回傳值的 Command
public interface ICommand : IRequest<Result> { }

// 有回傳值的 Command
public interface ICommand<TResponse> : IRequest<Result<TResponse>> { }

// 有回傳值的 Query（唯讀）
public interface IQuery<TResponse> : IRequest<Result<TResponse>> { }
```

> `ValidationBehavior` 和 `TransactionBehavior` 用 `where TRequest : ICommand` 限制只攔截 Command，Query 不會進入這兩個 Behavior。
