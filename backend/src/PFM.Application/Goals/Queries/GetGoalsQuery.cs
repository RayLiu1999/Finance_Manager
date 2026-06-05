using MediatR;
using PFM.Application.Common;
using PFM.Application.Goals.DTOs;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Goals.Queries;

/// <summary>GET /api/v1/goals</summary>
public record GetGoalsQuery(string? Status = null) : IQuery<IReadOnlyList<GoalDto>>;

public sealed class GetGoalsQueryHandler
    : IRequestHandler<GetGoalsQuery, Result<IReadOnlyList<GoalDto>>>
{
    public Task<Result<IReadOnlyList<GoalDto>>> Handle(GetGoalsQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Success<IReadOnlyList<GoalDto>>([]));
}
