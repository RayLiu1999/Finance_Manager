using MediatR;
using PFM.API.Extensions;
using PFM.Application.Assets.Commands;
using PFM.Application.Assets.Queries;

namespace PFM.API.Endpoints;

public static class AssetsEndpoints
{
    public static void MapAssets(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/assets").WithTags("Assets");

        g.MapGet("/", async (
            ISender sender,
            int? year, int? month,
            int page = 1, int limit = 50,
            CancellationToken ct = default) =>
        {
            var result = await sender.Send(new GetAssetsQuery(year, month, page, limit), ct);
            return result.ToPagedApiResponse(r => r.Items, r => r.Meta);
        })
        .WithName("GetAssets")
        .WithSummary("取得資產快照列表")
        .Produces<object>(200);

        g.MapPost("/", async (CreateAssetCommand command, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(command, ct);
            return result.ToApiResponse(201);
        })
        .WithName("CreateAsset")
        .WithSummary("新增資產快照")
        .Produces<object>(201)
        .Produces<object>(400);
    }
}
