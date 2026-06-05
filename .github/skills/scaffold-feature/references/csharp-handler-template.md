# C# Minimal API Endpoint 模板

## Endpoint 組織範本

```csharp
// src/PFM.API/Endpoints/{Resource}Endpoints.cs
public static class {Resource}Endpoints
{
    public static void Map{Resource}s(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/{resources}").WithTags("{Resources}");

        g.MapPost("/",          Create{Resource});
        g.MapGet("/",           List{Resource}s);
        g.MapGet("/{id:long}",  Get{Resource}ById);
        g.MapPut("/{id:long}",  Update{Resource});
        g.MapDelete("/{id:long}", Delete{Resource});
    }

    private static async Task<IResult> Create{Resource}(
        Create{Resource}Command cmd,
        ISender sender,
        CancellationToken ct)
    {
        var result = await sender.Send(cmd, ct);
        return result.IsSuccess
            ? Results.Created($"/api/v1/{resources}/{result.Value!.Id}", result.Value)
            : result.Error.ToHttpResult();
    }

    private static async Task<IResult> List{Resource}s(
        [AsParameters] List{Resource}sQuery query,
        ISender sender,
        CancellationToken ct)
    {
        var result = await sender.Send(query, ct);
        return result.IsSuccess
            ? Results.Ok(result.Value)
            : result.Error.ToHttpResult();
    }
}
```

## Error 轉 HTTP Result 擴展

```csharp
// src/PFM.API/Extensions/ErrorExtensions.cs
public static class ErrorExtensions
{
    public static IResult ToHttpResult(this Error error) => error.Code switch
    {
        var c when c.EndsWith("NOT_FOUND")    => Results.NotFound(WrapError(error)),
        var c when c.EndsWith("INVALID")      => Results.BadRequest(WrapError(error)),
        _                                      => Results.Problem(error.Message)
    };

    private static object WrapError(Error e) =>
        new { error = new { code = e.Code, message = e.Message } };
}
```

## Command / Query 記法

```csharp
// Command（改變狀態）
public record Create{Resource}Command(
    string Symbol,
    decimal Price
) : ICommand<{Resource}Dto>;

// Query（只讀）
public record List{Resource}sQuery(
    int Page = 1,
    int Limit = 20
) : IQuery<PagedResult<{Resource}Dto>>;
```

## Handler 範本

```csharp
public sealed class Create{Resource}CommandHandler
    : IRequestHandler<Create{Resource}Command, Result<{Resource}Dto>>
{
    private readonly I{Resource}Repository _repo;
    private readonly IUnitOfWork _uow;

    public async Task<Result<{Resource}Dto>> Handle(
        Create{Resource}Command cmd, CancellationToken ct)
    {
        // 1. 建立 Domain Aggregate（業務邏輯在 Domain 層）
        var entity = {Resource}.Create(...);

        // 2. 持久化
        _repo.Add(entity);
        await _uow.SaveChangesAsync(ct);

        // 3. 回傳 DTO
        return Result.Success({Resource}Dto.From(entity));
    }
}
```

