using Domain.Models;

namespace Application.DTOs;

public class GetSharedHomeDto
{
    public string Name { get; set; } = null!;
    public HomeKind Kind { get; set; }
    public double AreaM2 { get; set; }
    public List<GetVariantDto> Variants { get; set; } = [];
}
