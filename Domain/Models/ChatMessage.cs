namespace Domain.Models;

public class ChatMessage : Entity { public int HomeId { get; set; } public Home Home { get; set; } = null!; public ChatRole Role { get; set; } public required string Text { get; set; } /// <summary>Ҳолати пеш аз фармон, барои «бекор кун».</summary>
    public string? UndoJson { get; set; } }
