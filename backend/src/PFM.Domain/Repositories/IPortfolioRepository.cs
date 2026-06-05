using PFM.Domain.Aggregates.Portfolio;

namespace PFM.Domain.Repositories;

public interface IPortfolioRepository
{
    Task<Portfolio?> GetBySymbolAsync(string symbol, string market, CancellationToken ct = default);
    Task<IReadOnlyList<Portfolio>> GetAllAsync(CancellationToken ct = default);
    void Add(Portfolio portfolio);
}
