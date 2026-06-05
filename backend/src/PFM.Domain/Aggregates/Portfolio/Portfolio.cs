using PFM.Domain.Common;

namespace PFM.Domain.Aggregates.Portfolio;

/// <summary>持倉快照 Aggregate Root — 由 trades 計算彙整</summary>
public sealed class Portfolio : AggregateRoot<PortfolioId>
{
    private Portfolio() { } // EF Core 用

    public string Symbol { get; private set; } = default!;
    public string Market { get; private set; } = default!;
    public decimal Quantity { get; private set; }
    public decimal AvgCost { get; private set; }
    public decimal TotalCost { get; private set; }
    public decimal RealizedPnl { get; private set; }
    public decimal? LastPrice { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }

    public static Portfolio Create(string symbol, string market) =>
        new()
        {
            Id = new PortfolioId(0),
            Symbol = symbol.Trim().ToUpperInvariant(),
            Market = market.Trim().ToUpperInvariant(),
            Quantity = 0m,
            AvgCost = 0m,
            TotalCost = 0m,
            RealizedPnl = 0m,
            UpdatedAt = DateTimeOffset.UtcNow,
        };

    /// <summary>套用買入，更新加權平均成本</summary>
    public void ApplyBuy(decimal quantity, decimal price, decimal fee)
    {
        var newQty = Quantity + quantity;
        AvgCost = newQty == 0 ? 0m
            : (Quantity * AvgCost + quantity * price) / newQty;
        Quantity = newQty;
        TotalCost = Quantity * AvgCost;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    /// <summary>套用賣出，計算已實現損益</summary>
    public void ApplySell(decimal quantity, decimal price, decimal fee, decimal tax)
    {
        var realizedPnl = (price - AvgCost) * quantity - fee - tax;
        RealizedPnl += realizedPnl;
        Quantity -= quantity;
        if (Quantity < 0) Quantity = 0m; // 防禦性
        TotalCost = Quantity * AvgCost;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateLastPrice(decimal price)
    {
        LastPrice = price;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    /// <summary>未實現損益（需有 LastPrice）</summary>
    public decimal? UnrealizedPnl =>
        LastPrice.HasValue ? (LastPrice.Value - AvgCost) * Quantity : null;
}
