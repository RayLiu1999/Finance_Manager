using MediatR;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Trades.Commands.UpdateTrade;

/// <summary>PUT /api/v1/trades/{id}</summary>
public record UpdateTradeCommand(
    long Id,
    string TradeDate,
    decimal Quantity,
    decimal Price,
    decimal Fee,
    decimal Tax,
    string? Note
) : ICommand<TradeDto>;

public sealed class UpdateTradeCommandHandler
    : IRequestHandler<UpdateTradeCommand, Result<TradeDto>>
{
    public Task<Result<TradeDto>> Handle(UpdateTradeCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<TradeDto>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}
