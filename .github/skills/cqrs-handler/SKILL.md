---
name: cqrs-handler
description: >
  CQRS pattern: ICommand<T>/IQuery<T> marker interfaces, Handler scaffold,
  FluentValidation validator, DTO record definition, full vertical slice example.
  Use when: adding a new Command (state change), adding a new Query (read-only),
  writing a Handler, creating a FluentValidation validator, defining a DTO.
argument-hint: "Describe the command or query (e.g. 'PlaceTrade command' or 'GetPortfolioSummary query')"
---

# cqrs-handler — CQRS Command/Query 設計

> 本專案使用 MediatR 實作 CQRS。
> **Command** = 改變狀態，**Query** = 只讀。
> Endpoint 只呼叫 `sender.Send()`，業務邏輯在 Domain 層。

## Marker Interfaces

```csharp
// src/PFM.Application/Common/ICommand.cs
public interface ICommand<TResponse> : IRequest<Result<TResponse>> { }
public interface ICommand : IRequest<Result> { }

// src/PFM.Application/Common/IQuery.cs
public interface IQuery<TResponse> : IRequest<Result<TResponse>> { }
```

`Result<T>` 是本專案的錯誤傳遞機制，不 throw exception。

## Result Pattern

```csharp
// src/PFM.Application/Common/Result.cs
public class Result<T>
{
    private Result(T value) { IsSuccess = true; Value = value; }
    private Result(Error error) { IsSuccess = false; Error = error; }

    public bool IsSuccess { get; }
    public bool IsFailure => !IsSuccess;
    public T? Value { get; }
    public Error Error { get; } = Error.None;

    public static Result<T> Success(T value) => new(value);
    public static Result<T> Failure(Error error) => new(error);
}

public class Result
{
    public static Result Success() => new() { IsSuccess = true };
    public static Result<T> Success<T>(T value) => Result<T>.Success(value);
    public static Result Failure(Error error) => new() { IsSuccess = false, Error = error };
    public static Result<T> Failure<T>(Error error) => Result<T>.Failure(error);
}
```

## Command 垂直切片（完整範例）

### 1. Command Record
```csharp
// src/PFM.Application/Trades/Commands/PlaceTrade/PlaceTradeCommand.cs
public record PlaceTradeCommand(
    string Symbol,
    string Market,
    decimal Price,
    decimal Quantity,
    string TradeType,   // "BUY" | "SELL"
    DateOnly TradeDate,
    string? Note
) : ICommand<TradeDto>;
```

### 2. Validator
```csharp
// PlaceTradeCommandValidator.cs
public class PlaceTradeCommandValidator : AbstractValidator<PlaceTradeCommand>
{
    public PlaceTradeCommandValidator()
    {
        // 輸入格式驗證（業務規則在 Domain，這裡只驗格式）
        RuleFor(x => x.Symbol)
            .NotEmpty()
            .MaximumLength(20);

        RuleFor(x => x.Market)
            .NotEmpty()
            .Must(m => new[] { "TW", "US", "CRYPTO" }.Contains(m))
            .WithMessage("Market 必須是 TW、US 或 CRYPTO");

        RuleFor(x => x.Price)
            .GreaterThan(0).WithMessage("Price 必須大於 0");

        RuleFor(x => x.Quantity)
            .GreaterThan(0).WithMessage("Quantity 必須大於 0");

        RuleFor(x => x.TradeType)
            .Must(t => new[] { "BUY", "SELL" }.Contains(t))
            .WithMessage("TradeType 必須是 BUY 或 SELL");

        RuleFor(x => x.TradeDate)
            .LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.Today))
            .WithMessage("TradeDate 不能是未來日期");
    }
}
```

### 3. Handler
```csharp
// PlaceTradeCommandHandler.cs
public sealed class PlaceTradeCommandHandler
    : IRequestHandler<PlaceTradeCommand, Result<TradeDto>>
{
    private readonly ITradeRepository _repo;
    private readonly IUnitOfWork _uow;

    public PlaceTradeCommandHandler(ITradeRepository repo, IUnitOfWork uow)
    {
        _repo = repo;
        _uow = uow;
    }

    public async Task<Result<TradeDto>> Handle(
        PlaceTradeCommand cmd, CancellationToken ct)
    {
        // 1. 建立 Value Objects（驗證在 Domain 內部）
        var symbolResult = StockSymbol.Create(cmd.Symbol);
        if (symbolResult.IsFailure)
            return Result.Failure<TradeDto>(symbolResult.Error);

        var priceResult = Money.Create(cmd.Price);
        if (priceResult.IsFailure)
            return Result.Failure<TradeDto>(priceResult.Error);

        var qtyResult = Quantity.Create(cmd.Quantity);
        if (qtyResult.IsFailure)
            return Result.Failure<TradeDto>(qtyResult.Error);

        // 2. 呼叫 Domain 工廠方法（業務邏輯在這）
        var tradeResult = Trade.Place(
            symbolResult.Value!,
            cmd.Market,
            priceResult.Value!,
            qtyResult.Value!,
            TradeType.From(cmd.TradeType),
            cmd.TradeDate,
            cmd.Note);

        if (tradeResult.IsFailure)
            return Result.Failure<TradeDto>(tradeResult.Error);

        // 3. 持久化
        _repo.Add(tradeResult.Value!);
        await _uow.SaveChangesAsync(ct);

        // 4. 回傳 DTO
        return Result.Success(TradeDto.From(tradeResult.Value!));
    }
}
```

### 4. DTO
```csharp
// src/PFM.Application/Trades/DTOs/TradeDto.cs
public record TradeDto(
    long Id,
    string Symbol,
    string Market,
    decimal Price,
    decimal Quantity,
    string TradeType,
    DateOnly TradeDate,
    decimal Fee,
    decimal Tax,
    string? Note,
    DateTime CreatedAt)
{
    // 靜態 From() 方法：Domain Entity → DTO
    public static TradeDto From(Trade trade) => new(
        trade.Id.Value,
        trade.Symbol.Value,
        trade.Market,
        trade.Price.Amount,
        trade.Quantity.Value,
        trade.Type.ToString(),
        trade.TradeDate,
        trade.Fee.Amount,
        trade.Tax.Amount,
        trade.Note,
        trade.CreatedAt);
}
```

## Query 垂直切片（完整範例）

```csharp
// src/PFM.Application/Trades/Queries/GetTrades/GetTradesQuery.cs
public record GetTradesQuery(
    string? Symbol = null,
    string? Market = null,
    int Page = 1,
    int Limit = 20
) : IQuery<PagedResult<TradeDto>>;

// PagedResult.cs
public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Total,
    int Page,
    int Limit)
{
    public object Meta => new { total = Total, page = Page, limit = Limit };
}

// GetTradesQueryHandler.cs — Query 可直接用 DbContext（繞過 Repository）
public sealed class GetTradesQueryHandler
    : IRequestHandler<GetTradesQuery, Result<PagedResult<TradeDto>>>
{
    private readonly PfmDbContext _db;

    public async Task<Result<PagedResult<TradeDto>>> Handle(
        GetTradesQuery qry, CancellationToken ct)
    {
        var query = _db.Trades.AsNoTracking();

        if (!string.IsNullOrEmpty(qry.Symbol))
            query = query.Where(t => t.Symbol.Value == qry.Symbol.ToUpperInvariant());
        if (!string.IsNullOrEmpty(qry.Market))
            query = query.Where(t => t.Market == qry.Market);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(t => t.TradeDate)
            .ThenByDescending(t => t.Id.Value)
            .Skip((qry.Page - 1) * qry.Limit)
            .Take(qry.Limit)
            .Select(t => TradeDto.From(t))
            .ToListAsync(ct);

        return Result.Success(new PagedResult<TradeDto>(items, total, qry.Page, qry.Limit));
    }
}
```

## DI 注冊

```csharp
// src/PFM.API/Program.cs
// 一行搞定所有 Handler + Validator
builder.Services.AddMediatR(cfg =>
    cfg.RegisterServicesFromAssembly(typeof(PlaceTradeCommand).Assembly));

builder.Services.AddValidatorsFromAssembly(
    typeof(PlaceTradeCommandValidator).Assembly);
```

## Command vs Query 選擇

| 特徵 | Command | Query |
|---|---|---|
| 改變狀態 | ✅ | ❌ |
| 觸發 Domain Events | ✅ | ❌ |
| 在 Transaction 中執行 | ✅ (TransactionBehavior) | ❌ |
| 需要 FluentValidation | ✅ | 可選 |
| Repository 還是 DbContext | Repository | DbContext (AsNoTracking) |
| 回傳單一 DTO | ✅ 常見 | 可 PagedResult |

## 常見錯誤

```csharp
// ❌ 禁止在 Handler 寫業務邏輯
if (price <= 0) return Failure(...);  // 這應該在 Domain

// ❌ 禁止在 Endpoint 呼叫多個 Send
await sender.Send(cmd1);
await sender.Send(cmd2);  // 應該合成一個 Command

// ✅ Handler 只協調 Domain + Repository
var result = Trade.Place(...);  // 業務邏輯在 Domain
_repo.Add(result.Value);
await _uow.SaveChangesAsync(ct);
```
