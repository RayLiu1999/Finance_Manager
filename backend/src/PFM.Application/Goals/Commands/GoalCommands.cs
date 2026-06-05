using MediatR;
using PFM.Application.Common;
using PFM.Application.Goals.DTOs;

namespace PFM.Application.Goals.Commands;

/// <summary>POST /api/v1/goals</summary>
public record CreateGoalCommand(
    string Name,
    decimal TargetAmount,
    decimal CurrentAmount = 0m,
    string? Deadline = null,
    int Priority = 3
) : ICommand<GoalDto>;

public sealed class CreateGoalCommandHandler
    : IRequestHandler<CreateGoalCommand, Result<GoalDto>>
{
    public Task<Result<GoalDto>> Handle(CreateGoalCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<GoalDto>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}

/// <summary>PATCH /api/v1/goals/{id}</summary>
public record UpdateGoalProgressCommand(
    long Id,
    decimal CurrentAmount,
    string? Status = null
) : ICommand<GoalDto>;

public sealed class UpdateGoalProgressCommandHandler
    : IRequestHandler<UpdateGoalProgressCommand, Result<GoalDto>>
{
    public Task<Result<GoalDto>> Handle(UpdateGoalProgressCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<GoalDto>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}
