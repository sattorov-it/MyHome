using Application.Responses;

namespace Application.Interfaces;

public interface IVoiceService
{
    Task<ApiResponse<string>> SimplifyAsync(string text, CancellationToken ct);
}
