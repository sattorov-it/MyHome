namespace Domain.Models;

/// <summary>Один вариант плана. Все размеры в метрах, точка 0,0 — передний левый угол дома.</summary>
public class Variant : Entity
{
    public int HomeId { get; set; }
    public Home Home { get; set; } = null!;
    public int Number { get; set; }
    /// <summary>1 — первый этаж, 2 — второй. Этажи одного дома имеют одинаковый Number.</summary>
    public int Floor { get; set; } = 1;
    public double Width { get; set; }
    public double Depth { get; set; }
    public double PlotWidth { get; set; }
    public double PlotDepth { get; set; }
    public double HouseX { get; set; }
    public double HouseY { get; set; }
    public int SunScore { get; set; }
    public int ComfortScore { get; set; }
    public int? ThemeId { get; set; }
    public Theme? Theme { get; set; }
    public List<Space> Spaces { get; set; } = [];
    public List<Opening> Openings { get; set; } = [];
    public List<OutdoorItem> Outdoor { get; set; } = [];
}
