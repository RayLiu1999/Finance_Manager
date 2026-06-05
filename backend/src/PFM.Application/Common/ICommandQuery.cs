using MediatR;
using PFM.Application.Common;

namespace PFM.Application.Common;

/// <summary>Command Marker：會改變系統狀態的操作</summary>
public interface ICommand<TResponse> : IRequest<Result<TResponse>>;

/// <summary>Query Marker：只讀操作</summary>
public interface IQuery<TResponse> : IRequest<Result<TResponse>>;
