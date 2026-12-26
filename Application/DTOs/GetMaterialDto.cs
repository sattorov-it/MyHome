using Domain.Models;

namespace Application.DTOs;

public class GetMaterialDto
{
    public int Id { get; set; }
    public SurfaceKind Surface { get; set; }
    public string Name { get; set; } = null!;
    public BudgetLevel Level { get; set; }
    public string Color { get; set; } = null!;
    public decimal PricePerM2 { get; set; }
}
