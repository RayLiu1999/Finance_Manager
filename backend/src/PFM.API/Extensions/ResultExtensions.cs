using PFM.Application.Common;

namespace PFM.API.Extensions;

/// <summary>將 Result&lt;T&gt; 轉換成對應的 HTTP 回應</summary>
public static class ResultExtensions
{
    public static IResult ToApiResponse<T>(this Result<T> result, int successStatus = 200)
    {
        if (result.IsSuccess)
        {
            return successStatus switch
            {
                201 => Results.Created(string.Empty, new { data = result.Value }),
                204 => Results.NoContent(),
                _   => Results.Ok(new { data = result.Value }),
            };
        }

        return result.Error.Code switch
        {
            var c when c.EndsWith("_NOT_FOUND") => Results.NotFound(new
            {
                error = new { code = result.Error.Code, message = result.Error.Message }
            }),
            "INVALID_REQUEST" => Results.BadRequest(new
            {
                error = new { code = result.Error.Code, message = result.Error.Message }
            }),
            _ => Results.BadRequest(new
            {
                error = new { code = result.Error.Code, message = result.Error.Message }
            }),
        };
    }

    /// <summary>列表回應，包含 meta 分頁資訊</summary>
    public static IResult ToPagedApiResponse<T, TMeta>(
        this Result<T> result,
        Func<T, object> dataSelector,
        Func<T, TMeta> metaSelector)
    {
        if (result.IsSuccess)
            return Results.Ok(new
            {
                data = dataSelector(result.Value!),
                meta = metaSelector(result.Value!)
            });

        return result.ToApiResponse();
    }
}
