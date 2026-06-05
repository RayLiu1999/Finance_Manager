namespace PFM.Application.Portfolio.DTOs;

/// <summary>持倉彙總（持倉列表單筆）</summary>
public record PortfolioHoldingDto(
    long Id,
    string Symbol,
    string Market,
    string Quantity,
    string AvgCost,
    string TotalCost,
    string RealizedPnl,
    string? LastPrice,
    string? UnrealizedPnl,
    string? UnrealizedPnlPct,  // 未實現損益率 %
    string UpdatedAt
);

/// <summary>整體持倉彙總統計</summary>
public record PortfolioSummaryDto(
    string TotalCost,
    string TotalMarketValue,
    string TotalRealizedPnl,
    string TotalUnrealizedPnl,
    string TotalUnrealizedPnlPct,
    IReadOnlyList<PortfolioHoldingDto> Holdings
);

/// <summary>損益報表</summary>
public record PnlReportDto(
    string TotalRealizedPnl,
    string TotalUnrealizedPnl,
    string TotalPnl,
    IReadOnlyList<PortfolioHoldingDto> Holdings
);
