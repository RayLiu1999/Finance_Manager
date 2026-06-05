namespace PFM.Application.Cashflows.DTOs;

/// <summary>現金流 DTO</summary>
public record CashflowDto(
    long Id,
    string FlowDate,         // "yyyy-MM-dd"
    string Category,         // income / housing / food / transport / invest / other
    string? SubCategory,
    string Amount,           // 正數收入、負數支出
    string Currency,
    string? Note,
    string CreatedAt
);
