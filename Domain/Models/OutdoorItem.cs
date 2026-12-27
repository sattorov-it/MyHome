namespace Domain.Models;

/// <summary>Бассейн, гараж или терраса. Координаты на участке, а не в доме.</summary>
public class OutdoorItem : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public OutdoorKind Kind { get; set; } public double X { get; set; } public double Y { get; set; } public double Width { get; set; } public double Depth { get; set; } }
