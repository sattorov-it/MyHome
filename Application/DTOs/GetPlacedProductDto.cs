using Domain.Models;

namespace Application.DTOs;

public class GetPlacedProductDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public ProductKind Kind { get; set; }
    public string Name { get; set; } = null!;
    public double X { get; set; }
    public double Y { get; set; }
    public int Rotation { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Height { get; set; }
    public string Color { get; set; } = null!;
}
