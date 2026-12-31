using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class UpdatePlacedProductDto
{
    /// <summary>Если мебель перенесли в другую комнату.</summary>
    public int? SpaceId { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public int Rotation { get; set; }
    [RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string? Color { get; set; }
}
