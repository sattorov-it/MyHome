namespace Application.DTOs;

public class CostLineDto
{
    public string Group { get; set; } = null!;
    public string Name { get; set; } = null!;
    public double Quantity { get; set; }
    public string Unit { get; set; } = null!;
    public decimal Price { get; set; }
    public decimal Sum { get; set; }
}
