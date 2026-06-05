using MediatR;
using PFM.Application.Assets.DTOs;
using PFM.Application.Common;
using PFM.Application.Trades.DTOs;

namespace PFM.Application.Assets.Commands;

/// <summary>POST /api/v1/assets</summary>
public record CreateAssetCommand(
    string SnapshotDate,
    string Category,
    string Name,
    decimal Amount,
    string Currency = "TWD",
    decimal? FxRate = null,
    string? Note = null
) : ICommand<AssetDto>;

public sealed class CreateAssetCommandHandler
    : IRequestHandler<CreateAssetCommand, Result<AssetDto>>
{
    public Task<Result<AssetDto>> Handle(CreateAssetCommand request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Failure<AssetDto>(Error.BusinessRule("NOT_IMPLEMENTED", "尚未實作")));
}
