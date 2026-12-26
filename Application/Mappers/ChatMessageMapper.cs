using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class ChatMessageMapper
{
    public static GetChatMessageDto ToDto(this ChatMessage model) => new()
    {
        Id = model.Id,
        Role = model.Role,
        Text = model.Text,
        CanUndo = model.UndoJson != null,
        CreatedAt = model.CreatedAt
    };
}
