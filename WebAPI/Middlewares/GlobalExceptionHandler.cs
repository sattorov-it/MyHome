using System.Net;
using Application.Exceptions;
using Application.Responses;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;

namespace WebAPI.Middlewares;

public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var (code, message) = exception switch
        {
            AppException e => (e.Code, e.Message),
            DbUpdateConcurrencyException => (HttpStatusCode.Conflict, "Каси дигар инро ҳозир иваз кард. Аз нав кӯшиш кунед"),
            DbUpdateException { InnerException: Npgsql.PostgresException { SqlState: "23505" } } => (HttpStatusCode.Conflict, "Чунин маълумот аллакай ҳаст"),
            _ => (HttpStatusCode.InternalServerError, "Хатои сервер")
        };
        if (code == HttpStatusCode.InternalServerError) logger.LogError(exception, "Хатои ногаҳонӣ: {Path}", httpContext.Request.Path);

        httpContext.Response.StatusCode = (int)code;
        await httpContext.Response.WriteAsJsonAsync(new ApiResponse<string>(code, message), cancellationToken);
        return true;
    }
}
