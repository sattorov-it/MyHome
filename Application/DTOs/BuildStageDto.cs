namespace Application.DTOs;

public class BuildStageDto
{
    public string Name { get; set; } = null!;
    public int Percent { get; set; }
    public decimal Sum { get; set; }
    public int Weeks { get; set; }
}
