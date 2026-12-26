namespace Domain.Models;

public class Vote : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public required string VoterName { get; set; } public int Stars { get; set; } public string? Comment { get; set; } }
