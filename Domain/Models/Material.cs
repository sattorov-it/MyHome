namespace Domain.Models;

public class Material : Entity { public SurfaceKind Surface { get; set; } public required string Name { get; set; } public BudgetLevel Level { get; set; } public required string Color { get; set; } public decimal PricePerM2 { get; set; } }
