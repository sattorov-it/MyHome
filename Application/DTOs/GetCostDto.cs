namespace Application.DTOs;

public class GetCostDto
{
    public decimal Total { get; set; }
    public decimal PerM2 { get; set; }
    public List<CostLineDto> Lines { get; set; } = [];
    public List<BuildStageDto> Stages { get; set; } = [];
    public string Note { get; set; } = null!;
}
