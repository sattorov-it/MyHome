namespace Domain.Models;

public class Space : Entity
{
    public int VariantId { get; set; }
    public Variant Variant { get; set; } = null!;
    public RoomKind Kind { get; set; }
    public required string Name { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double SunHours { get; set; }
    public int? FloorId { get; set; }
    public Material? Floor { get; set; }
    public int? WallId { get; set; }
    public Material? Wall { get; set; }
    public string WallColor { get; set; } = "#f4f1ea";
    public List<PlacedProduct> Products { get; set; } = [];
    public double Area => Math.Round(Width * Depth, 2);
}
