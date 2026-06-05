using MediatR;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Trades.Queries.GetTrades;

/// <summary>GET /api/v1/trades?symbol=&market=&page=&limit=</summary>
public record GetTradesQuery(
    string? Symbol = null,
    string? Market = null,
    int Page = 1,
    int Limit = 20
) : IQuery<GetTradesResult>;

public record GetTradesResult(IReadOnlyList<TradeDto> Items, PaginationMeta Meta);

public sealed class GetTradesQueryHandler
    : IRequestHandler<GetTradesQuery, Result<GetTradesResult>>
{
    public Task<Result<GetTradesResult>> Handle(GetTradesQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Success(new GetTradesResult([], new PaginationMeta(0, 1, 20))));
}
