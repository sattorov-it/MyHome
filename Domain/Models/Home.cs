namespace Domain.Models;

/// <summary>Пожелание человека: сколько земли или квартира, какие комнаты.</summary>
public class Home : Entity
{
    public Guid OwnerId { get; set; }
    public required string Name { get; set; }
    public HomeKind Kind { get; set; }
    /// <summary>Площадь участка или квартиры, м². 1 сотка = 100 м².</summary>
    public double AreaM2 { get; set; }
    /// <summary>Отношение длины участка к ширине, например 1.5.</summary>
    public double PlotRatio { get; set; } = 1.5;
    /// <summary>В какую сторону смотрит вход. От этого зависит солнце в комнатах.</summary>
    public Side Facade { get; set; } = Side.South;
    public BudgetLevel Budget { get; set; } = BudgetLevel.Standard;
    public bool Pool { get; set; }
    public bool Garage { get; set; }
    public bool Terrace { get; set; }
    // внешний вид дома в 3D
    public string RoofShape { get; set; } = "Gable";
    public string RoofColor { get; set; } = "#9e3b2a";
    public string HouseColor { get; set; } = "#efe3cc";
    public string FenceKind { get; set; } = "Wood";
    public string FenceColor { get; set; } = "#c9a06c";
    public string TerraceKind { get; set; } = "Open";
    public int? ChosenVariantId { get; set; }
    public List<RoomWish> Rooms { get; set; } = [];
    public List<Variant> Variants { get; set; } = [];
    public List<ChatMessage> Messages { get; set; } = [];
}
