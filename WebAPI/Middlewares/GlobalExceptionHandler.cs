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
            DbUpdateConcurrencyException => (HttpStatusCode.Conflict, "Кто-то другой только что это изменил. Попробуйте ещё раз"),
            DbUpdateException { InnerException: Npgsql.PostgresException { SqlState: "23505" } } => (HttpStatusCode.Conflict, "Такие данные уже есть"),
            _ => (HttpStatusCode.InternalServerError, "Ошибка сервера")
        };
        if (code == HttpStatusCode.InternalServerError) logger.LogError(exception, "Неожиданная ошибка: {Path}", httpContext.Request.Path);

        httpContext.Response.StatusCode = (int)code;
        await httpContext.Response.WriteAsJsonAsync(new ApiResponse<string>(code, message), cancellationToken);
        return true;
    }
}
