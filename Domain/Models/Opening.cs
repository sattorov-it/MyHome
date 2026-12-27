namespace Domain.Models;

/// <summary>Дверь или окно. (X, Y) — середина, Horizontal: в стене вдоль X.</summary>
public class Opening : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public OpeningKind Kind { get; set; } public double X { get; set; } public double Y { get; set; } public double Length { get; set; } public bool Horizontal { get; set; } }
