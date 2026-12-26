using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class ChangePasswordDto
{
    [Required]
    public string OldPassword { get; set; } = null!;
    [Required, StringLength(64, MinimumLength = 6)]
    public string NewPassword { get; set; } = null!;
}
