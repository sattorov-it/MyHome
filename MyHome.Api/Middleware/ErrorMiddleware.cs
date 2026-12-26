using System.Net;
using Microsoft.EntityFrameworkCore;
using MyHome.Application.Common;

namespace MyHome.Api.Middleware;

public class ErrorMiddleware(RequestDelegate next, ILogger<ErrorMiddleware> log)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try { await next(ctx); }
        catch (AppException e) { await Write(ctx, e.Code, e.Message); }
        catch (DbUpdateConcurrencyException) { await Write(ctx, HttpStatusCode.Conflict, "Каси дигар инро ҳозир иваз кард. Аз нав кӯшиш кунед"); }
        catch (DbUpdateException e) when (e.InnerException is Npgsql.PostgresException { SqlState: "23505" }) { await Write(ctx, HttpStatusCode.Conflict, "Чунин маълумот аллакай ҳаст"); }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            log.LogError(e, "Хатои ногаҳонӣ: {Path}", ctx.Request.Path);
            await Write(ctx, HttpStatusCode.InternalServerError, "Хатои сервер");
        }
    }

    private static Task Write(HttpContext ctx, HttpStatusCode code, string message)
    {
        if (ctx.Response.HasStarted) return Task.CompletedTask;
        ctx.Response.StatusCode = (int)code;
        return ctx.Response.WriteAsJsonAsync(Response<object>.Fail(code, message));
    }
}
