namespace Application.Interfaces;

/// <summary>Внешняя модель AI. Если ключа нет, IsEnabled = false и чат работает в простом режиме.</summary>
public interface IAiClient
{
    bool IsEnabled { get; }
    Task<string?> AskAsync(string system, string question, CancellationToken ct);
}
