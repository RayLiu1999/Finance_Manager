namespace PFM.Application.Goals.DTOs;

/// <summary>財務目標 DTO</summary>
public record GoalDto(
    long Id,
    string Name,
    string TargetAmount,
    string CurrentAmount,
    string? Deadline,        // "yyyy-MM-dd"
    int Priority,
    string Status,           // active / completed / paused
    string ProgressPct,      // 進度百分比
    string CreatedAt
);
