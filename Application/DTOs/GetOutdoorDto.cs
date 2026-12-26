using Domain.Models;

namespace Application.DTOs;

public class GetOutdoorDto
{
    public OutdoorKind Kind { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
}
