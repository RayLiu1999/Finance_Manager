using MediatR;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Trades.Queries.GetTradeById;

/// <summary>GET /api/v1/trades/{id}</summary>
public record GetTradeByIdQuery(long Id) : IQuery<TradeDto>;

public sealed class GetTradeByIdQueryHandler
    : IRequestHandler<GetTradeByIdQuery, Result<TradeDto>>
{
    public Task<Result<TradeDto>> Handle(GetTradeByIdQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<TradeDto>(Error.NotFound("Trade", request.Id)));
}
