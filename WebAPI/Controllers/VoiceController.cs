using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[EnableRateLimiting("chat")]
[Route("api/v1/voice")]
public class VoiceController(IVoiceService service) : ControllerBase
{
    /// <summary>Переводит обычную речь в понятные программе фразы (нужен ключ Gemini)</summary>
    [HttpPost("simplify")]
    public async Task<ApiResponse<string>> Simplify(TextDto dto, CancellationToken ct)
    {
        return await service.SimplifyAsync(dto.Text, ct);
    }
}
