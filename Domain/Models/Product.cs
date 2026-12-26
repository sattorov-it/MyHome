namespace Domain.Models;

public class Product : Entity
{
    public ProductKind Kind { get; set; }
    public required string Name { get; set; }
    public BudgetLevel Level { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Height { get; set; }
    public required string Color { get; set; }
    public decimal Price { get; set; }
}
