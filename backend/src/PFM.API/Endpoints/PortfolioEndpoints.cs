using MediatR;
using PFM.API.Extensions;
using PFM.Application.Portfolio.Queries;

namespace PFM.API.Endpoints;

public static class PortfolioEndpoints
{
    public static void MapPortfolio(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/portfolio").WithTags("Portfolio");

        g.MapGet("/summary", async (ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetPortfolioSummaryQuery(), ct);
            return result.ToApiResponse();
        })
        .WithName("GetPortfolioSummary")
        .WithSummary("取得持倉彙總（含未實現損益）")
        .Produces<object>(200);

        g.MapGet("/pnl", async (ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetPnlReportQuery(), ct);
            return result.ToApiResponse();
        })
        .WithName("GetPnlReport")
        .WithSummary("取得損益報表（已實現 + 未實現）")
        .Produces<object>(200);
    }
}
