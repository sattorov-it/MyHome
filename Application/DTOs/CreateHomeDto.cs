using System.ComponentModel.DataAnnotations;
using Domain.Models;

namespace Application.DTOs;

public class CreateHomeDto
{
    [Required, StringLength(80)]
    public string Name { get; set; } = null!;
    public HomeKind Kind { get; set; }
    [Range(20, 10000)]
    public double AreaM2 { get; set; }
    [Range(0.5, 4)]
    public double PlotRatio { get; set; }
    public Side Facade { get; set; }
    public BudgetLevel Budget { get; set; }
    public bool Pool { get; set; }
    public bool Garage { get; set; }
    public bool Terrace { get; set; }
    [Required]
    public Dictionary<RoomKind, int> Rooms { get; set; } = [];
}
