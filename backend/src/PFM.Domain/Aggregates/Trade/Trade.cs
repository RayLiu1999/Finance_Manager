using PFM.Domain.Aggregates.Trade.Events;
using PFM.Domain.Common;
using PFM.Domain.ValueObjects;

namespace PFM.Domain.Aggregates.Trade;

/// <summary>交易 Aggregate Root — 每筆買賣紀錄</summary>
public sealed class Trade : AggregateRoot<TradeId>
{
    private Trade() { } // EF Core 用

    public string Symbol { get; private set; } = default!;
    public string Market { get; private set; } = default!;   // TW / US / CRYPTO
    public DateOnly TradeDate { get; private set; }
    public string TradeType { get; private set; } = default!; // BUY / SELL
    public decimal Quantity { get; private set; }
    public decimal Price { get; private set; }
    public decimal Fee { get; private set; }
    public decimal Tax { get; private set; }
    public decimal TotalAmount { get; private set; }
    public string CostMethod { get; private set; } = "AVG";
    public string? Note { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    /// <summary>建立一筆新交易（工廠方法）</summary>
    public static Trade Place(
        string symbol, string market, DateOnly tradeDate,
        string tradeType, decimal quantity, decimal price,
        decimal fee, decimal tax, string costMethod = "AVG", string? note = null)
    {
        var trade = new Trade
        {
            Id = TradeId.New(),
            Symbol = symbol.Trim().ToUpperInvariant(),
            Market = market.Trim().ToUpperInvariant(),
            TradeDate = tradeDate,
            TradeType = tradeType.Trim().ToUpperInvariant(),
            Quantity = quantity,
            Price = price,
            Fee = fee,
            Tax = tax,
            TotalAmount = CalculateTotalAmount(tradeType, quantity, price, fee, tax),
            CostMethod = costMethod,
            Note = note,
            CreatedAt = DateTimeOffset.UtcNow,
        };

        trade.RaiseDomainEvent(new TradePlacedDomainEvent(trade.Id));
        return trade;
    }

    /// <summary>更新交易紀錄（行為方法）</summary>
    public void Update(
        DateOnly tradeDate, decimal quantity, decimal price,
        decimal fee, decimal tax, string? note)
    {
        TradeDate = tradeDate;
        Quantity = quantity;
        Price = price;
        Fee = fee;
        Tax = tax;
        TotalAmount = CalculateTotalAmount(TradeType, quantity, price, fee, tax);
        Note = note;

        RaiseDomainEvent(new TradeUpdatedDomainEvent(Id));
    }

    public void MarkDeleted() =>
        RaiseDomainEvent(new TradeDeletedDomainEvent(Id, Symbol, Market));

    private static decimal CalculateTotalAmount(
        string tradeType, decimal quantity, decimal price, decimal fee, decimal tax)
    {
        var gross = quantity * price;
        return tradeType.Equals("BUY", StringComparison.OrdinalIgnoreCase)
            ? gross + fee
            : gross - fee - tax;
    }
}
