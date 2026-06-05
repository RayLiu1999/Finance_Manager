using MediatR;
using PFM.API.Extensions;
using PFM.Application.Cashflows.Commands;
using PFM.Application.Cashflows.Queries;

namespace PFM.API.Endpoints;

public static class CashflowsEndpoints
{
    public static void MapCashflows(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/cashflows").WithTags("Cashflows");

        g.MapGet("/", async (
            ISender sender,
            int? year, int? month, string? category,
            int page = 1, int limit = 20,
            CancellationToken ct = default) =>
        {
            var result = await sender.Send(new GetCashflowsQuery(year, month, category, page, limit), ct);
            return result.ToPagedApiResponse(r => r.Items, r => r.Meta);
        })
        .WithName("GetCashflows")
        .WithSummary("取得現金流列表")
        .Produces<object>(200);

        g.MapPost("/", async (CreateCashflowCommand command, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(command, ct);
            return result.ToApiResponse(201);
        })
        .WithName("CreateCashflow")
        .WithSummary("新增現金流紀錄")
        .Produces<object>(201)
        .Produces<object>(400);
    }
}
