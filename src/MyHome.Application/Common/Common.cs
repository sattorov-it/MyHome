using System.Net;
using Microsoft.EntityFrameworkCore;
using MyHome.Domain.Model;

namespace MyHome.Application.Common;

/// <summary>Ҳамаи ҷавобҳои API як шакл доранд.</summary>
public class Response<T>
{
    public int StatusCode { get; init; }
    public string Message { get; init; } = "";
    public T? Data { get; init; }
    public List<string> Errors { get; init; } = [];

    public static Response<T> Ok(T data, string message = "Иҷро шуд") => new() { StatusCode = 200, Data = data, Message = message };
    public static Response<T> Fail(HttpStatusCode code, string message, params string[] errors) => new() { StatusCode = (int)code, Message = message, Errors = [.. errors] };
}

public record PagedList<T>(List<T> Items, int Page, int PageSize, int Total)
{
    public int TotalPages => (int)Math.Ceiling(Total / (double)PageSize);
}

public class PageQuery
{
    private int _page = 1, _size = 20;
    public int Page { get => _page; set => _page = Math.Max(1, value); }
    public int PageSize { get => _size; set => _size = Math.Clamp(value, 1, 100); }
}

/// <summary>Хатои қоидаи барнома. Middleware онро ба ҷавоби фаҳмо табдил медиҳад.</summary>
public class AppException(HttpStatusCode code, string message) : Exception(message)
{
    public HttpStatusCode Code { get; } = code;
    public static AppException NotFound(string what) => new(HttpStatusCode.NotFound, $"{what} ёфт нашуд");
    public static AppException Bad(string message) => new(HttpStatusCode.BadRequest, message);
    public static AppException Conflict(string message) => new(HttpStatusCode.Conflict, message);
    public static AppException Forbidden(string message = "Ба ин кор ҳуқуқ надоред") => new(HttpStatusCode.Forbidden, message);
}

public interface ICurrentUser { Guid Id { get; } bool IsAdmin { get; } }

/// <summary>Модели берунии AI. Агар калид набошад, IsEnabled = false ва чат дар режими оддӣ кор мекунад.</summary>
public interface IAiClient
{
    bool IsEnabled { get; }
    Task<string?> AskAsync(string system, string question, CancellationToken ct);
}

public interface IAppDbContext
{
    DbSet<Home> Homes { get; }
    DbSet<Variant> Variants { get; }
    DbSet<Space> Spaces { get; }
    DbSet<Material> Materials { get; }
    DbSet<Product> Products { get; }
    DbSet<PlacedProduct> PlacedProducts { get; }
    DbSet<Theme> Themes { get; }
    DbSet<Vote> Votes { get; }
    DbSet<ChatMessage> Messages { get; }
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public static class PagingExtensions
{
    public static async Task<PagedList<T>> ToPagedAsync<T>(this IQueryable<T> q, PageQuery p, CancellationToken ct = default) =>
        new(await q.Skip((p.Page - 1) * p.PageSize).Take(p.PageSize).ToListAsync(ct), p.Page, p.PageSize, await q.CountAsync(ct));
}
