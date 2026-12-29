namespace Application.DTOs;

public class GetVariantDto
{
    public int Id { get; set; }
    public int Number { get; set; }
    public int Floor { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double HouseArea { get; set; }
    public double PlotWidth { get; set; }
    public double PlotDepth { get; set; }
    public double HouseX { get; set; }
    public double HouseY { get; set; }
    public double GardenArea { get; set; }
    public int SunScore { get; set; }
    public int ComfortScore { get; set; }
    public string? Theme { get; set; }
    public List<GetSpaceDto> Spaces { get; set; } = [];
    public List<GetOpeningDto> Openings { get; set; } = [];
    public List<GetOutdoorDto> Outdoor { get; set; } = [];
}
