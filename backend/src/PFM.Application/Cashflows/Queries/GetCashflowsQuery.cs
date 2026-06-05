using MediatR;
using PFM.Application.Cashflows.DTOs;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Cashflows.Queries;

/// <summary>GET /api/v1/cashflows?year=&month=&category=&page=&limit=</summary>
public record GetCashflowsQuery(
    int? Year = null,
    int? Month = null,
    string? Category = null,
    int Page = 1,
    int Limit = 20
) : IQuery<GetCashflowsResult>;

public record GetCashflowsResult(IReadOnlyList<CashflowDto> Items, PaginationMeta Meta);

public sealed class GetCashflowsQueryHandler
    : IRequestHandler<GetCashflowsQuery, Result<GetCashflowsResult>>
{
    public Task<Result<GetCashflowsResult>> Handle(GetCashflowsQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Success(new GetCashflowsResult([], new PaginationMeta(0, 1, 20))));
}
