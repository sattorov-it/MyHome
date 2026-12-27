namespace Domain.Models;

public class ChatMessage : Entity { public int HomeId { get; set; } public Home Home { get; set; } = null!; public ChatRole Role { get; set; } public required string Text { get; set; } /// <summary>Состояние до команды, для «отмени».</summary>
    public string? UndoJson { get; set; } }
