using Microsoft.EntityFrameworkCore;
using PFM.Domain.Aggregates.Portfolio;
using PFM.Domain.Repositories;

namespace PFM.Infrastructure.Persistence.Repositories;

public sealed class EfCorePortfolioRepository(PfmDbContext context) : IPortfolioRepository
{
    public async Task<Portfolio?> GetBySymbolAsync(string symbol, string market, CancellationToken ct = default) =>
        await context.Portfolios
            .FirstOrDefaultAsync(p => p.Symbol == symbol.ToUpperInvariant() && p.Market == market.ToUpperInvariant(), ct);

    public async Task<IReadOnlyList<Portfolio>> GetAllAsync(CancellationToken ct = default) =>
        await context.Portfolios
            .Where(p => p.Quantity > 0)
            .OrderBy(p => p.Symbol)
            .ToListAsync(ct);

    public void Add(Portfolio portfolio) => context.Portfolios.Add(portfolio);
}
