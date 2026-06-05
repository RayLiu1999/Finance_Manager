using MediatR;
using PFM.Application.Cashflows.DTOs;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Cashflows.Commands;

/// <summary>POST /api/v1/cashflows</summary>
public record CreateCashflowCommand(
    string FlowDate,
    string Category,
    string? SubCategory,
    decimal Amount,
    string Currency = "TWD",
    string? Note = null
) : ICommand<CashflowDto>;

public sealed class CreateCashflowCommandHandler
    : IRequestHandler<CreateCashflowCommand, Result<CashflowDto>>
{
    public Task<Result<CashflowDto>> Handle(CreateCashflowCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<CashflowDto>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}
