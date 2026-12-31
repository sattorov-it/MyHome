using System.ComponentModel.DataAnnotations;
using Domain.Models;

namespace Application.DTOs;

public class CreateMaterialDto
{
    public SurfaceKind Surface { get; set; }
    [Required, StringLength(80)]
    public string Name { get; set; } = null!;
    public BudgetLevel Level { get; set; }
    [Required, RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string Color { get; set; } = null!;
    [Range(0, 1000000)]
    public decimal PricePerM2 { get; set; }
}
