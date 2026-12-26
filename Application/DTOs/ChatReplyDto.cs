namespace Application.DTOs;

public class ChatReplyDto
{
    public string Text { get; set; } = null!;
    public bool Changed { get; set; }
    public string Mode { get; set; } = null!;
}
