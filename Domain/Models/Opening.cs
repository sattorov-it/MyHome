namespace Domain.Models;

/// <summary>Дар ё тиреза. (X, Y) миёнаи он, Horizontal: дар девори қад-қади X.</summary>
public class Opening : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public OpeningKind Kind { get; set; } public double X { get; set; } public double Y { get; set; } public double Length { get; set; } public bool Horizontal { get; set; } }
