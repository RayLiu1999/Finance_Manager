namespace PFM.Application.Common;

/// <summary>Result Pattern — 跨層錯誤傳遞，不用 throw 控制流程</summary>
public sealed class Result<T>
{
    public bool IsSuccess { get; }
    public bool IsFailure => !IsSuccess;
    public T? Value { get; }
    public Error Error { get; }

    private Result(T value) { IsSuccess = true; Value = value; Error = Error.None; }
    private Result(Error error) { IsSuccess = false; Error = error; }

    public static Result<T> Success(T value) => new(value);
    public static Result<T> Failure(Error error) => new(error);
}

public static class Result
{
    public static Result<T> Success<T>(T value) => Result<T>.Success(value);
    public static Result<T> Failure<T>(Error error) => Result<T>.Failure(error);
}

public sealed record Error(string Code, string Message)
{
    public static readonly Error None = new(string.Empty, string.Empty);

    public static Error NotFound(string resource, long id) =>
        new($"{resource.ToUpperInvariant()}_NOT_FOUND", $"{resource} #{id} 不存在");

    public static Error Validation(string message) =>
        new("INVALID_REQUEST", message);

    public static Error BusinessRule(string code, string message) =>
        new(code, message);
}
