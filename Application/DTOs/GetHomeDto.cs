using Domain.Models;

namespace Application.DTOs;

public class GetHomeDto
{
    public int Id { get; set; }
    public string Name { get; set; } = null!;
    public HomeKind Kind { get; set; }
    public double AreaM2 { get; set; }
    public double Sotikh { get; set; }
    public double PlotRatio { get; set; }
    public Side Facade { get; set; }
    public BudgetLevel Budget { get; set; }
    public bool Pool { get; set; }
    public bool Garage { get; set; }
    public bool Terrace { get; set; }
    public Dictionary<RoomKind, int> Rooms { get; set; } = [];
    public int VariantCount { get; set; }
    public int? ChosenVariantId { get; set; }
    public Dictionary<RoomKind, int> UpperRooms { get; set; } = [];
    public string RoofShape { get; set; } = null!;
    public string RoofColor { get; set; } = null!;
    public string HouseColor { get; set; } = null!;
    public string FenceKind { get; set; } = null!;
    public string FenceColor { get; set; } = null!;
    public string TerraceKind { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
}
