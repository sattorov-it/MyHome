using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class SetPasswordDto
{
    [Required, StringLength(100, MinimumLength = 6, ErrorMessage = "Пароль должен быть не короче 6 символов")]
    public string Password { get; set; } = null!;
}
