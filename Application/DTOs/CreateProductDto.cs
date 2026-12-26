using System.ComponentModel.DataAnnotations;
using Domain.Models;

namespace Application.DTOs;

public class CreateProductDto
{
    public ProductKind Kind { get; set; }
    [Required, StringLength(80)]
    public string Name { get; set; } = null!;
    public BudgetLevel Level { get; set; }
    [Range(0.1, 5)]
    public double Width { get; set; }
    [Range(0.1, 5)]
    public double Depth { get; set; }
    [Range(0.01, 3)]
    public double Height { get; set; }
    [Required, RegularExpression("^#[0-9a-fA-F]{6}$")]
    public string Color { get; set; } = null!;
    [Range(0, 1000000)]
    public decimal Price { get; set; }
}
