using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

/// <summary>Крыша, цвет стен и забор.</summary>
public class ExteriorDto
{
    private const string Color = "^#[0-9a-fA-F]{6}$";

    [Required, RegularExpression("^(Gable|Hip|Flat)$")]
    public string RoofShape { get; set; } = null!;
    [Required, RegularExpression(Color)]
    public string RoofColor { get; set; } = null!;
    [Required, RegularExpression(Color)]
    public string HouseColor { get; set; } = null!;
    [Required, RegularExpression("^(Wood|Brick|Metal|None)$")]
    public string FenceKind { get; set; } = null!;
    [Required, RegularExpression(Color)]
    public string FenceColor { get; set; } = null!;
    [Required, RegularExpression("^(Open|Railing|Canopy|Gazebo)$")]
    public string TerraceKind { get; set; } = "Open";
}
