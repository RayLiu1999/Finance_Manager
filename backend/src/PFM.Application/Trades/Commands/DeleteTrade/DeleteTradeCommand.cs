using MediatR;
using PFM.Application.Common;

namespace PFM.Application.Trades.Commands.DeleteTrade;

/// <summary>DELETE /api/v1/trades/{id}</summary>
public record DeleteTradeCommand(long Id) : ICommand<bool>;

public sealed class DeleteTradeCommandHandler
    : IRequestHandler<DeleteTradeCommand, Result<bool>>
{
    public Task<Result<bool>> Handle(DeleteTradeCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<bool>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}
