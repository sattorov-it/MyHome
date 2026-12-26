namespace Application.DTOs;

public class GetThemeDto
{
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public string WallColor { get; set; } = null!;
    public string AccentColor { get; set; } = null!;
    public string WoodColor { get; set; } = null!;
}
