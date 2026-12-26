using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class FinishSpaceDto
{
    public int? FloorId { get; set; }
    public int? WallId { get; set; }
    [RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string? WallColor { get; set; }
}
