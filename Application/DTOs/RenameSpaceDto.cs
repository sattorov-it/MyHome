using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class RenameSpaceDto
{
    [Required, StringLength(40)]
    public string Name { get; set; } = null!;
}
