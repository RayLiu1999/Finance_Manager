---
applyTo: "backend/**/*.cs"
---

# C# 後端編碼規範（Clean Architecture + DDD + CQRS）

## 基本原則

1. **架構分層不可越界**：`PFM.API` → `PFM.Application` → `PFM.Domain`，禁止跨層依賴
2. **Domain 層零 NuGet 依賴**：`PFM.Domain` 不得 reference 任何外部套件
3. **Endpoint 只呼叫 `sender.Send()`**，不寫任何業務邏輯
4. **所有跨層錯誤使用 `Result<T>` Pattern**，不用 throw/catch 控制流程

## 錯誤處理（Result Pattern）

```csharp
// ✅ 正確：回傳 Result<T>
public async Task<Result<TradeDto>> Handle(PlaceTradeCommand cmd, CancellationToken ct)
{
    if (cmd.Price <= 0)
        return Result.Failure<TradeDto>(TradeErrors.InvalidPrice);
    // ...
    return Result.Success(TradeDto.From(trade));
}

// ❌ 錯誤：用 Exception 控制業務流程
throw new ArgumentException("Price must be positive");
```

## 命名規範

- Class/Interface：PascalCase（`TradeRepository`, `ITradeRepository`）
- Interface：以 `I` 開頭（`ITradeRepository`, `IPriceProvider`）
- record Command/Query：以動詞 + 名詞 + Command/Query 命名（`PlaceTradeCommand`, `GetTradesQuery`）
- Async 方法：以 `Async` 結尾（`GetByIdAsync`, `SaveChangesAsync`）
- 測試方法：`MethodName_Scenario_ExpectedResult`（`PlaceTrade_WithNegativePrice_ReturnsFailure`）

## Minimal API Endpoint 規範

```csharp
// Endpoint 只做路由 + 呼叫 MediatR，不寫業務邏輯
public static class TradesEndpoints
{
    public static void MapTrades(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/trades").WithTags("Trades");

        g.MapPost("/", async (PlaceTradeCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/trades/{result.Value!.Id}", new { data = result.Value })
                : result.Error.ToHttpResult();
        });

        g.MapGet("/", async ([AsParameters] GetTradesQuery qry, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(qry, ct);
            return result.IsSuccess
                ? Results.Ok(new { data = result.Value!.Items, meta = result.Value.Meta })
                : result.Error.ToHttpResult();
        });
    }
}
```

## CQRS Handler 規範

```csharp
// Command Handler — 協調 Domain + Repository
public sealed class PlaceTradeCommandHandler
    : IRequestHandler<PlaceTradeCommand, Result<TradeDto>>
{
    private readonly ITradeRepository _repo;
    private readonly IUnitOfWork _uow;
    private readonly ILogger<PlaceTradeCommandHandler> _logger;

    public async Task<Result<TradeDto>> Handle(PlaceTradeCommand cmd, CancellationToken ct)
    {
        // 1. 呼叫 Domain 工廠方法（業務邏輯在 Domain 裡）
        var tradeResult = Trade.Place(
            StockSymbol.Create(cmd.Symbol),
            Money.Create(cmd.Price),
            Quantity.Create(cmd.Quantity),
            TradeType.From(cmd.TradeType));

        if (tradeResult.IsFailure)
            return Result.Failure<TradeDto>(tradeResult.Error);

        // 2. 持久化
        _repo.Add(tradeResult.Value);
        await _uow.SaveChangesAsync(ct);

        _logger.LogInformation("Trade placed {TradeId} {Symbol}", tradeResult.Value.Id, cmd.Symbol);
        return Result.Success(TradeDto.From(tradeResult.Value));
    }
}
```

## Domain Aggregate 規範

```csharp
public sealed class Trade : AggregateRoot<TradeId>
{
    private Trade() { }  // EF Core private constructor

    public StockSymbol Symbol { get; private set; } = null!;
    public Money Price { get; private set; } = null!;
    public Quantity Quantity { get; private set; } = null!;

    // 工廠方法：業務邏輯在這，不在 Handler
    public static Result<Trade> Place(StockSymbol symbol, Money price, Quantity qty, TradeType type)
    {
        if (price.Amount <= 0)
            return Result.Failure<Trade>(TradeErrors.InvalidPrice);

        var trade = new Trade { Symbol = symbol, Price = price, Quantity = qty };
        trade.RaiseDomainEvent(new TradePlacedDomainEvent(trade.Id, symbol, price));
        return Result.Success(trade);
    }
}
```

## 日誌

```csharp
// 使用 Serilog，structured logging
_logger.LogInformation("Trade placed {TradeId} {Symbol}", trade.Id, trade.Symbol);
_logger.LogWarning("Slow query {QueryName} took {ElapsedMs}ms", queryName, elapsed);
_logger.LogError("DB error in {Handler}: {Error}", nameof(PlaceTradeCommandHandler), ex.Message);

// 禁止 log.Printf、fmt.Println
```

## 測試

```go
// Table-driven tests
func TestCalculateAvgCost(t *testing.T) {
    tests := []struct {
        name     string
        current  float64
        currentQ float64
        buyPrice float64
        buyQ     float64
        want     float64
    }{
        {"first purchase", 0, 0, 100, 10, 100},
        {"average down",  100, 10, 80, 10, 90},
        {"average up",    80, 10, 100, 10, 90},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            got := CalculateAvgCost(tt.current, tt.currentQ, tt.buyPrice, tt.buyQ)
            if math.Abs(got-tt.want) > 0.001 {
                t.Errorf("got %.4f, want %.4f", got, tt.want)
            }
        })
    }
}
```

## 禁止事項

- `SELECT *` 在任何 SQL 查詢中
- 在 struct 中儲存 `context.Context`
- `panic` 在 handler 或 domain 層（只在 `main` 初始化失敗時允許）
- hardcode 任何 API key、密碼、DB 連線字串
- 回傳含有 PostgreSQL 錯誤詳情或 stack trace 的 HTTP response
