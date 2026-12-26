using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/homes/{id:int}/chat")]
public class ChatController(IChatService service) : ControllerBase
{
    [HttpGet]
    public async Task<ApiResponse<List<GetChatMessageDto>>> GetHistory(int id)
    {
        return await service.GetHistoryAsync(id);
    }

    /// <summary>«диванро кабуд кун», «услуби миллӣ», «чанд сомонӣ мешавад?», «бекор кун»</summary>
    [HttpPost]
    [EnableRateLimiting("chat")]
    public async Task<ApiResponse<ChatReplyDto>> Ask(int id, ChatAskDto dto, CancellationToken ct)
    {
        return await service.AskAsync(id, dto.Text, ct);
    }
}
