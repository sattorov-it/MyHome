using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class CreatePlacedProductDto
{
    public int SpaceId { get; set; }
    public int ProductId { get; set; }
    public double? X { get; set; }
    public double? Y { get; set; }
    public int Rotation { get; set; }
    [RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string? Color { get; set; }
}
