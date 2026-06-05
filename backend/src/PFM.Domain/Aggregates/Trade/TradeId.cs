namespace PFM.Domain.Aggregates.Trade;

public record TradeId(long Value)
{
    public static TradeId New() => new(0); // EF Core BIGSERIAL，Insert 後由 DB 指派
    public override string ToString() => Value.ToString();
}
