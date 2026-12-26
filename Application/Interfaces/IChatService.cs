using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IChatService
{
    Task<ApiResponse<List<GetChatMessageDto>>> GetHistoryAsync(int homeId);
    Task<ApiResponse<ChatReplyDto>> AskAsync(int homeId, string text, CancellationToken ct);
}
