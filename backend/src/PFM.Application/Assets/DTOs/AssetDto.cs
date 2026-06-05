namespace PFM.Application.Assets.DTOs;

/// <summary>資產快照 DTO</summary>
public record AssetDto(
    long Id,
    string SnapshotDate,     // "yyyy-MM-dd"
    string Category,         // stock / cash / real_estate / crypto / other
    string Name,
    string Amount,
    string Currency,
    string? FxRate,
    string? Note,
    string CreatedAt
);
