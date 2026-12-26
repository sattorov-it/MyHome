using Domain.Models;

namespace Application.DTOs;

public class GetProductDto
{
    public int Id { get; set; }
    public ProductKind Kind { get; set; }
    public string Name { get; set; } = null!;
    public BudgetLevel Level { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Height { get; set; }
    public string Color { get; set; } = null!;
    public decimal Price { get; set; }
}
