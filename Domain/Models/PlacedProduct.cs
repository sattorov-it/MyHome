namespace Domain.Models;

/// <summary>Мебел дар хона. (X, Y) миёнаи он нисбат ба кунҷи ҳамон хона.</summary>
public class PlacedProduct : Entity { public int SpaceId { get; set; } public Space Space { get; set; } = null!; public int ProductId { get; set; } public Product Product { get; set; } = null!; public double X { get; set; } public double Y { get; set; } public int Rotation { get; set; } public required string Color { get; set; } }
