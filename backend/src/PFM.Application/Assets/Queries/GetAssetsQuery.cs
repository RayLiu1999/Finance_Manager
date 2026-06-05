using MediatR;
using PFM.Application.Assets.DTOs;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Assets.Queries;

/// <summary>GET /api/v1/assets?year=&month=</summary>
public record GetAssetsQuery(int? Year = null, int? Month = null, int Page = 1, int Limit = 50)
    : IQuery<GetAssetsResult>;

public record GetAssetsResult(IReadOnlyList<AssetDto> Items, PaginationMeta Meta);

public sealed class GetAssetsQueryHandler
    : IRequestHandler<GetAssetsQuery, Result<GetAssetsResult>>
{
    public Task<Result<GetAssetsResult>> Handle(GetAssetsQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Success(new GetAssetsResult([], new PaginationMeta(0, 1, 50))));
}
