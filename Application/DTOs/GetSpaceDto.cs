using Domain.Models;

namespace Application.DTOs;

public class GetSpaceDto
{
    public int Id { get; set; }
    public RoomKind Kind { get; set; }
    public string Name { get; set; } = null!;
    public double X { get; set; }
    public double Y { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Area { get; set; }
    public double SunHours { get; set; }
    public string? Floor { get; set; }
    public string? FloorColor { get; set; }
    public string? Wall { get; set; }
    public string WallColor { get; set; } = null!;
    public List<GetPlacedProductDto> Products { get; set; } = [];
}
