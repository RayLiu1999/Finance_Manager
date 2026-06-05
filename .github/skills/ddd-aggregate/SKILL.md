---
name: ddd-aggregate
description: >
  DDD Aggregate design: AggregateRoot<T>, Entity<T>, Value Objects (immutable records),
  Strongly-Typed IDs, Domain Events, RaiseDomainEvent/PopDomainEvents pattern.
  Use when: creating a new Aggregate Root, designing Value Objects, adding Domain Events,
  implementing Strongly-Typed IDs, building the Domain layer from scratch.
argument-hint: "Describe the aggregate or domain concept (e.g. 'Trade aggregate with TradePlaced event')"
---

# ddd-aggregate — DDD 聚合根設計

> Domain 層是本專案的核心，**零 NuGet 依賴**，只用 C# 標準庫。
> 業務規則必須在這裡，不能洩漏到 Application 或 Infrastructure 層。

## 目錄結構

```
src/PFM.Domain/
  Common/
    AggregateRoot.cs       ← 基底類別（包含 Domain Events）
    Entity.cs
    IDomainEvent.cs
  Aggregates/
    Trade/
      Trade.cs             ← Aggregate Root
      TradeId.cs           ← Strongly-Typed ID
      Events/
        TradePlacedDomainEvent.cs
  ValueObjects/
    Money.cs
    StockSymbol.cs
    Quantity.cs
  Repositories/
    ITradeRepository.cs    ← interface only（Port）
    IUnitOfWork.cs
```

## AggregateRoot 基底類別

```csharp
// src/PFM.Domain/Common/AggregateRoot.cs
public abstract class AggregateRoot<TId>
{
    private readonly List<IDomainEvent> _domainEvents = new();

    public TId Id { get; protected set; } = default!;

    public IReadOnlyList<IDomainEvent> DomainEvents => _domainEvents.AsReadOnly();

    protected void RaiseDomainEvent(IDomainEvent domainEvent)
        => _domainEvents.Add(domainEvent);

    public IReadOnlyList<IDomainEvent> PopDomainEvents()
    {
        var events = _domainEvents.ToList();
        _domainEvents.Clear();
        return events;
    }
}

public abstract class Entity<TId>
{
    public TId Id { get; protected set; } = default!;
}

public interface IDomainEvent { }
```

## Strongly-Typed ID

```csharp
// src/PFM.Domain/Aggregates/Trade/TradeId.cs
// record 自動提供值語意（==、!=、GetHashCode）
public record TradeId(long Value)
{
    public static TradeId New() => new(0);  // EF Core 會在 SaveChanges 後填入實際值
    public override string ToString() => Value.ToString();
}

// 其他範例：
public record PortfolioId(long Value);
public record AssetId(long Value);
```

## Value Objects（不可變）

```csharp
// src/PFM.Domain/ValueObjects/Money.cs
// record = 不可變 + 值語意（非常適合 Value Object）
public record Money
{
    public decimal Amount { get; }

    private Money(decimal amount) => Amount = amount;

    public static Result<Money> Create(decimal amount)
    {
        if (amount < 0)
            return Result.Failure<Money>(DomainErrors.Money.NegativeAmount);
        return Result.Success(new Money(amount));
    }

    // Value Object 行為
    public Money Add(Money other) => new(Amount + other.Amount);
    public Money Multiply(decimal factor) => new(Amount * factor);
    public bool IsZero => Amount == 0;

    public override string ToString() => Amount.ToString("F2");
}

// src/PFM.Domain/ValueObjects/StockSymbol.cs
public record StockSymbol
{
    public string Value { get; }

    private StockSymbol(string value) => Value = value;

    public static Result<StockSymbol> Create(string symbol)
    {
        if (string.IsNullOrWhiteSpace(symbol))
            return Result.Failure<StockSymbol>(DomainErrors.StockSymbol.Empty);
        if (symbol.Length > 20)
            return Result.Failure<StockSymbol>(DomainErrors.StockSymbol.TooLong);
        return Result.Success(new StockSymbol(symbol.ToUpperInvariant().Trim()));
    }
}

// src/PFM.Domain/ValueObjects/Quantity.cs
public record Quantity
{
    public decimal Value { get; }

    private Quantity(decimal value) => Value = value;

    public static Result<Quantity> Create(decimal value)
    {
        if (value <= 0)
            return Result.Failure<Quantity>(DomainErrors.Quantity.MustBePositive);
        return Result.Success(new Quantity(value));
    }
}
```

## Aggregate Root — 完整範例

```csharp
// src/PFM.Domain/Aggregates/Trade/Trade.cs
public sealed class Trade : AggregateRoot<TradeId>
{
    // ✅ EF Core 用的私有無參建構式
    private Trade() { }

    // ✅ 屬性只有 getter（透過工廠方法設定）
    public StockSymbol Symbol { get; private set; } = null!;
    public string Market { get; private set; } = null!;
    public Money Price { get; private set; } = null!;
    public Quantity Quantity { get; private set; } = null!;
    public TradeType Type { get; private set; }
    public DateOnly TradeDate { get; private set; }
    public Money Fee { get; private set; } = null!;
    public Money Tax { get; private set; } = null!;
    public string? Note { get; private set; }
    public DateTime CreatedAt { get; private set; }

    // ✅ 工廠方法（靜態，回傳 Result<T>，不 throw）
    public static Result<Trade> Place(
        StockSymbol symbol,
        string market,
        Money price,
        Quantity quantity,
        TradeType type,
        DateOnly tradeDate,
        string? note = null)
    {
        // 業務規則驗證
        if (!new[] { "TW", "US", "CRYPTO" }.Contains(market))
            return Result.Failure<Trade>(TradeErrors.InvalidMarket);

        var fee = CalcFee(price, quantity, type);
        var tax = CalcTax(price, quantity, type, market);

        var trade = new Trade
        {
            Id = TradeId.New(),
            Symbol = symbol,
            Market = market,
            Price = price,
            Quantity = quantity,
            Type = type,
            TradeDate = tradeDate,
            Fee = fee,
            Tax = tax,
            Note = note,
            CreatedAt = DateTime.UtcNow
        };

        // 發佈 Domain Event
        trade.RaiseDomainEvent(new TradePlacedDomainEvent(
            trade.Id, symbol.Value, price.Amount, quantity.Value, type));

        return Result.Success(trade);
    }

    // ✅ 行為方法（業務邏輯）
    public Result UpdateNote(string? note)
    {
        Note = note;
        return Result.Success();
    }

    // ✅ 私有計算方法
    private static Money CalcFee(Money price, Quantity qty, TradeType type)
    {
        // 台股手續費 0.1425%（買賣各收）
        var feeAmount = price.Amount * qty.Value * 0.001425m;
        return Money.Create(Math.Round(feeAmount, 0)).Value;
    }

    private static Money CalcTax(Money price, Quantity qty, TradeType type, string market)
    {
        if (type != TradeType.Sell || market != "TW") return Money.Create(0).Value;
        // 台股賣出稅 0.3%（ETF 0.1%，此處簡化為 0.3%）
        var taxAmount = price.Amount * qty.Value * 0.003m;
        return Money.Create(Math.Round(taxAmount, 0)).Value;
    }
}
```

## Domain Events

```csharp
// src/PFM.Domain/Aggregates/Trade/Events/TradePlacedDomainEvent.cs
public record TradePlacedDomainEvent(
    TradeId TradeId,
    string Symbol,
    decimal Price,
    decimal Quantity,
    TradeType TradeType) : IDomainEvent;
```

Domain Events 的**發佈時機**：
- 在 Aggregate 工廠方法 / 行為方法裡呼叫 `RaiseDomainEvent()`
- `PopDomainEvents()` 在 `SaveChangesAsync()` 後由 Infrastructure 層呼叫

## Domain Errors（靜態定義）

```csharp
// src/PFM.Domain/Aggregates/Trade/TradeErrors.cs
public static class TradeErrors
{
    public static readonly Error NotFound = new("TRADE_NOT_FOUND", "交易紀錄不存在");
    public static readonly Error InvalidMarket = new("TRADE_INVALID_MARKET", "無效的市場代碼");
    public static Error Forbidden(TradeId id) =>
        new("TRADE_FORBIDDEN", $"無法存取交易 {id.Value}");
}

// src/PFM.Domain/Common/Error.cs
public record Error(string Code, string Message)
{
    public static readonly Error None = new(string.Empty, string.Empty);
}
```

## 注意事項

- `AggregateRoot<TId>` 的 `Id` 在 `TradeId.New()` 時為 0，EF Core `SaveChanges` 後會被更新為 DB 生成的 BIGSERIAL 值
- Value Objects 用 `OwnsOne()` 對應到 EF Core（在 Configuration 設定）
- Domain Events 不在 Domain 層發佈，而是在 `SaveChangesAsync()` 後由 MediatR `Publish()` 處理
