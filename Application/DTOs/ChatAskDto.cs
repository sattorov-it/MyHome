using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class ChatAskDto
{
    [Required, StringLength(500)]
    public string Text { get; set; } = null!;
}
