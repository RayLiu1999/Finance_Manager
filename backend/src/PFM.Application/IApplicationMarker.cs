namespace PFM.Application;

/// <summary>
/// 這是一個 Marker Interface，僅用於 MediatR 的 Assembly Scanning。
/// 透過這個介面，MediatR 可以找到整個 PFM.Application 專案並掃描所有的 Handlers。
/// </summary>
public interface IApplicationMarker { }
