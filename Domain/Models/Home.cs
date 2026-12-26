namespace Domain.Models;

/// <summary>Хоҳиши одам: чанд замин ё квартира, кадом хонаҳо.</summary>
public class Home : Entity
{
    public Guid OwnerId { get; set; }
    public required string Name { get; set; }
    public HomeKind Kind { get; set; }
    /// <summary>Масоҳати замин ё квартира, м². 1 сотих = 100 м².</summary>
    public double AreaM2 { get; set; }
    /// <summary>Дарозии замин нисбат ба бараш, масалан 1.5.</summary>
    public double PlotRatio { get; set; } = 1.5;
    /// <summary>Даромадгоҳ ба кадом тараф нигоҳ мекунад. Аз ин офтоби хонаҳо вобаста аст.</summary>
    public Side Facade { get; set; } = Side.South;
    public BudgetLevel Budget { get; set; } = BudgetLevel.Standard;
    public bool Pool { get; set; }
    public bool Garage { get; set; }
    public bool Terrace { get; set; }
    /// <summary>Рамзи пайванди умумӣ барои овоздиҳии оила.</summary>
    public string? ShareCode { get; set; }
    public int? ChosenVariantId { get; set; }
    public List<RoomWish> Rooms { get; set; } = [];
    public List<Variant> Variants { get; set; } = [];
    public List<ChatMessage> Messages { get; set; } = [];
}
