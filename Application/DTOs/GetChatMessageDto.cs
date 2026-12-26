using Domain.Models;

namespace Application.DTOs;

public class GetChatMessageDto
{
    public int Id { get; set; }
    public ChatRole Role { get; set; }
    public string Text { get; set; } = null!;
    public bool CanUndo { get; set; }
    public DateTime CreatedAt { get; set; }
}
