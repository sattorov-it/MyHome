using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class UpdatePlacedProductDto
{
    public double X { get; set; }
    public double Y { get; set; }
    public int Rotation { get; set; }
    [RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string? Color { get; set; }
}
