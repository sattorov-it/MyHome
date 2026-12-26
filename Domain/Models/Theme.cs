namespace Domain.Models;

public class Theme : Entity
{
    public required string Code { get; set; }
    public required string Name { get; set; }
    public required string WallColor { get; set; }
    /// <summary>Ранги диван ва дигар чизҳои мулоим.</summary>
    public required string AccentColor { get; set; }
    public required string WoodColor { get; set; }
}
