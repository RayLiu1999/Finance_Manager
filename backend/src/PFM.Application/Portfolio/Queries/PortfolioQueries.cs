using MediatR;
using PFM.Application.Common;
using PFM.Application.Portfolio.DTOs;

namespace PFM.Application.Portfolio.Queries;

/// <summary>GET /api/v1/portfolio/summary</summary>
public record GetPortfolioSummaryQuery : IQuery<PortfolioSummaryDto>;

public sealed class GetPortfolioSummaryQueryHandler
    : IRequestHandler<GetPortfolioSummaryQuery, Result<PortfolioSummaryDto>>
{
    public Task<Result<PortfolioSummaryDto>> Handle(GetPortfolioSummaryQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Success(new PortfolioSummaryDto("0", "0", "0", "0", "0", [])));
}

/// <summary>GET /api/v1/portfolio/pnl</summary>
public record GetPnlReportQuery : IQuery<PnlReportDto>;

public sealed class GetPnlReportQueryHandler
    : IRequestHandler<GetPnlReportQuery, Result<PnlReportDto>>
{
    public Task<Result<PnlReportDto>> Handle(GetPnlReportQuery request, CancellationToken cancellationToken)
        => Task.FromResult(Result.Success(new PnlReportDto("0", "0", "0", [])));
}
