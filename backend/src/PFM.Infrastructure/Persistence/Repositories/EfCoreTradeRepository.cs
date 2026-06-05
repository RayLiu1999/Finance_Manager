using Microsoft.EntityFrameworkCore;
using PFM.Domain.Aggregates.Trade;
using PFM.Domain.Repositories;

namespace PFM.Infrastructure.Persistence.Repositories;

public sealed class EfCoreTradeRepository(PfmDbContext context) : ITradeRepository
{
    public async Task<Trade?> GetByIdAsync(TradeId id, CancellationToken ct = default) =>
        await context.Trades.FirstOrDefaultAsync(t => t.Id == id, ct);

    public async Task<(IReadOnlyList<Trade> Items, int Total)> GetPagedAsync(
        string? symbol, string? market, int page, int limit, CancellationToken ct = default)
    {
        var query = context.Trades.AsQueryable();

        if (!string.IsNullOrWhiteSpace(symbol))
            query = query.Where(t => t.Symbol == symbol.ToUpperInvariant());

        if (!string.IsNullOrWhiteSpace(market))
            query = query.Where(t => t.Market == market.ToUpperInvariant());

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(t => t.TradeDate)
            .ThenByDescending(t => t.Id.Value)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync(ct);

        return (items, total);
    }

    public void Add(Trade trade) => context.Trades.Add(trade);
    public void Remove(Trade trade) => context.Trades.Remove(trade);
}
