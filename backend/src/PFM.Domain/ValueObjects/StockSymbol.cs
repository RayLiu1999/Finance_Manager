namespace PFM.Domain.ValueObjects;

/// <summary>股票代號值物件，如 "2330"、"AAPL"</summary>
public sealed record StockSymbol(string Value)
{
    public static StockSymbol Create(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("股票代號不可為空", nameof(value));
        var upper = value.Trim().ToUpperInvariant();
        if (upper.Length > 20)
            throw new ArgumentException("股票代號長度不可超過 20 字元", nameof(value));
        return new(upper);
    }

    public override string ToString() => Value;
}
