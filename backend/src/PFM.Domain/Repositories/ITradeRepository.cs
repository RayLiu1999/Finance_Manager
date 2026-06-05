using PFM.Domain.Aggregates.Trade;

namespace PFM.Domain.Repositories;

public interface ITradeRepository
{
    Task<Trade?> GetByIdAsync(TradeId id, CancellationToken ct = default);
    Task<(IReadOnlyList<Trade> Items, int Total)> GetPagedAsync(
        string? symbol, string? market, int page, int limit, CancellationToken ct = default);
    void Add(Trade trade);
    void Remove(Trade trade);
}
