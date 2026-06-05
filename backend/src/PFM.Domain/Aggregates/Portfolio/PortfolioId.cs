namespace PFM.Domain.Aggregates.Portfolio;

public record PortfolioId(long Value)
{
    public override string ToString() => Value.ToString();
}
