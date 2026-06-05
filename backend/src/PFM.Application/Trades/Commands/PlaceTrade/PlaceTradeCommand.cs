using MediatR;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Trades.Commands.PlaceTrade;

/// <summary>POST /api/v1/trades</summary>
public record PlaceTradeCommand(
    string Symbol,
    string Market,
    string TradeDate,   // "yyyy-MM-dd"
    string TradeType,   // BUY / SELL
    decimal Quantity,
    decimal Price,
    decimal Fee,
    decimal Tax,
    string CostMethod = "AVG",
    string? Note = null
) : ICommand<TradeDto>;

public sealed class PlaceTradeCommandHandler
    : IRequestHandler<PlaceTradeCommand, Result<TradeDto>>
{
    public Task<Result<TradeDto>> Handle(PlaceTradeCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<TradeDto>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}
