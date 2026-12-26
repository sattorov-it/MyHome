using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class RegisterDto
{
    [Required, StringLength(80, MinimumLength = 2)]
    public string FullName { get; set; } = null!;
    [Required, EmailAddress, StringLength(120)]
    public string Email { get; set; } = null!;
    [Required, StringLength(64, MinimumLength = 6)]
    public string Password { get; set; } = null!;
}
