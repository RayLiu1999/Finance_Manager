using MediatR;
using PFM.API.Extensions;
using PFM.Application.Goals.Commands;
using PFM.Application.Goals.Queries;

namespace PFM.API.Endpoints;

public static class GoalsEndpoints
{
    public static void MapGoals(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/goals").WithTags("Goals");

        g.MapGet("/", async (ISender sender, string? status, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetGoalsQuery(status), ct);
            return result.ToApiResponse();
        })
        .WithName("GetGoals")
        .WithSummary("取得財務目標列表")
        .Produces<object>(200);

        g.MapPost("/", async (CreateGoalCommand command, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(command, ct);
            return result.ToApiResponse(201);
        })
        .WithName("CreateGoal")
        .WithSummary("新增財務目標")
        .Produces<object>(201)
        .Produces<object>(400);

        g.MapPatch("/{id:long}", async (long id, UpdateGoalProgressCommand command, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(command with { Id = id }, ct);
            return result.ToApiResponse();
        })
        .WithName("UpdateGoalProgress")
        .WithSummary("更新目標進度與狀態")
        .Produces<object>(200)
        .Produces<object>(404);
    }
}
