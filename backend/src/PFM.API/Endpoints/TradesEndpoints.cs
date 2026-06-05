using MediatR;
using PFM.API.Extensions;
using PFM.Application.Trades.Commands.DeleteTrade;
using PFM.Application.Trades.Commands.PlaceTrade;
using PFM.Application.Trades.Commands.UpdateTrade;
using PFM.Application.Trades.Queries.GetTradeById;
using PFM.Application.Trades.Queries.GetTrades;

namespace PFM.API.Endpoints;

public static class TradesEndpoints
{
    public static void MapTrades(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/trades").WithTags("Trades");

        g.MapGet("/", async (
            ISender sender,
            string? symbol, string? market,
            int page = 1, int limit = 20,
            CancellationToken ct = default) =>
        {
            var result = await sender.Send(new GetTradesQuery(symbol, market, page, limit), ct);
            return result.ToPagedApiResponse(r => r.Items, r => r.Meta);
        })
        .WithName("GetTrades")
        .WithSummary("取得交易列表（支援分頁與篩選）")
        .Produces<object>(200);

        g.MapGet("/{id:long}", async (long id, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetTradeByIdQuery(id), ct);
            return result.ToApiResponse();
        })
        .WithName("GetTradeById")
        .WithSummary("取得單筆交易")
        .Produces<object>(200)
        .Produces<object>(404);

        g.MapPost("/", async (PlaceTradeCommand command, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(command, ct);
            return result.ToApiResponse(201);
        })
        .WithName("PlaceTrade")
        .WithSummary("新增交易紀錄")
        .Produces<object>(201)
        .Produces<object>(400);

        g.MapPut("/{id:long}", async (long id, UpdateTradeCommand command, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(command with { Id = id }, ct);
            return result.ToApiResponse();
        })
        .WithName("UpdateTrade")
        .WithSummary("更新交易紀錄")
        .Produces<object>(200)
        .Produces<object>(400)
        .Produces<object>(404);

        g.MapDelete("/{id:long}", async (long id, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DeleteTradeCommand(id), ct);
            return result.ToApiResponse(204);
        })
        .WithName("DeleteTrade")
        .WithSummary("刪除交易紀錄")
        .Produces(204)
        .Produces<object>(404);
    }
}
