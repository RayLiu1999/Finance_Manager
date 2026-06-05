namespace PFM.Application.Trades.DTOs;

/// <summary>交易 DTO（回傳給前端）</summary>
public record TradeDto(
    long Id,
    string Symbol,
    string Market,
    string TradeDate,        // "yyyy-MM-dd"
    string TradeType,        // BUY / SELL
    string Quantity,         // string 避免 JS 浮點誤差
    string Price,
    string Fee,
    string Tax,
    string TotalAmount,
    string CostMethod,
    string? Note,
    string CreatedAt         // ISO 8601
);

/// <summary>列表用分頁 meta</summary>
public record PaginationMeta(int Total, int Page, int Limit);
