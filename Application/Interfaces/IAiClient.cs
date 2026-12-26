namespace Application.Interfaces;

/// <summary>Модели берунии AI. Агар калид набошад, IsEnabled = false ва чат дар режими оддӣ кор мекунад.</summary>
public interface IAiClient
{
    bool IsEnabled { get; }
    Task<string?> AskAsync(string system, string question, CancellationToken ct);
}
