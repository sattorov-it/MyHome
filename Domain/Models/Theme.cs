namespace Domain.Models;

public class Theme : Entity
{
    public required string Code { get; set; }
    public required string Name { get; set; }
    public required string WallColor { get; set; }
    /// <summary>Цвет дивана и других мягких вещей.</summary>
    public required string AccentColor { get; set; }
    public required string WoodColor { get; set; }
}
