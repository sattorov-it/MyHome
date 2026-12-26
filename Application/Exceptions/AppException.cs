using System.Net;

namespace Application.Exceptions;

/// <summary>Хатои қоидаи барнома. GlobalExceptionHandler онро ба ҷавоби фаҳмо табдил медиҳад.</summary>
public class AppException(HttpStatusCode code, string message) : Exception(message)
{
    public HttpStatusCode Code { get; } = code;
    public static AppException NotFound(string what) => new(HttpStatusCode.NotFound, $"{what} ёфт нашуд");
    public static AppException Bad(string message) => new(HttpStatusCode.BadRequest, message);
    public static AppException Conflict(string message) => new(HttpStatusCode.Conflict, message);
}
