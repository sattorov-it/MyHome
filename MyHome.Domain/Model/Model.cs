namespace MyHome.Domain.Model;

public enum HomeKind { Land, Apartment }
public enum Side { North, East, South, West }
public enum BudgetLevel { Economy, Standard, Premium }
public enum RoomKind { Hall, Living, Kitchen, Bedroom, Kids, Guest, Office, Bathroom, Storage, Corridor }
public enum OpeningKind { Entrance, Door, Window }
public enum OutdoorKind { Pool, Garage, Terrace }
public enum SurfaceKind { Floor, Wall }
public enum ProductKind { Sofa, Tv, CoffeeTable, Rug, Fridge, Stove, Sink, KitchenCabinet, DiningTable, Bed, Wardrobe, Nightstand, KidsBed, Desk, Bookshelf, Toilet, Basin, Shower, Washer, ShoeRack, Shelf, Dastarkhan }
public enum ChatRole { User, Assistant }

public static class Roles { public const string Admin = "Admin"; public const string User = "User"; public static readonly string[] All = [Admin, User]; }

public abstract class Entity { public int Id { get; set; } public DateTime CreatedAt { get; set; } = DateTime.UtcNow; }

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

public class RoomWish : Entity { public int HomeId { get; set; } public Home Home { get; set; } = null!; public RoomKind Kind { get; set; } public int Count { get; set; } }

/// <summary>Як варианти план. Ҳамаи андозаҳо бо метр, нуқтаи 0,0 кунҷи чапи пеши хона.</summary>
public class Variant : Entity
{
    public int HomeId { get; set; }
    public Home Home { get; set; } = null!;
    public int Number { get; set; }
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
    public List<Vote> Votes { get; set; } = [];
}

public class Space : Entity
{
    public int VariantId { get; set; }
    public Variant Variant { get; set; } = null!;
    public RoomKind Kind { get; set; }
    public required string Name { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double SunHours { get; set; }
    public int? FloorId { get; set; }
    public Material? Floor { get; set; }
    public int? WallId { get; set; }
    public Material? Wall { get; set; }
    public string WallColor { get; set; } = "#f4f1ea";
    public List<PlacedProduct> Products { get; set; } = [];
    public double Area => Math.Round(Width * Depth, 2);
}

/// <summary>Дар ё тиреза. (X, Y) миёнаи он, Horizontal: дар девори қад-қади X.</summary>
public class Opening : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public OpeningKind Kind { get; set; } public double X { get; set; } public double Y { get; set; } public double Length { get; set; } public bool Horizontal { get; set; } }

/// <summary>Ҳавз, гараж ё айвон. Координата дар замин, на дар хона.</summary>
public class OutdoorItem : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public OutdoorKind Kind { get; set; } public double X { get; set; } public double Y { get; set; } public double Width { get; set; } public double Depth { get; set; } }

public class Material : Entity { public SurfaceKind Surface { get; set; } public required string Name { get; set; } public BudgetLevel Level { get; set; } public required string Color { get; set; } public decimal PricePerM2 { get; set; } }

public class Product : Entity
{
    public ProductKind Kind { get; set; }
    public required string Name { get; set; }
    public BudgetLevel Level { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Height { get; set; }
    public required string Color { get; set; }
    public decimal Price { get; set; }
}

/// <summary>Мебел дар хона. (X, Y) миёнаи он нисбат ба кунҷи ҳамон хона.</summary>
public class PlacedProduct : Entity { public int SpaceId { get; set; } public Space Space { get; set; } = null!; public int ProductId { get; set; } public Product Product { get; set; } = null!; public double X { get; set; } public double Y { get; set; } public int Rotation { get; set; } public required string Color { get; set; } }

public class Theme : Entity
{
    public required string Code { get; set; }
    public required string Name { get; set; }
    public required string WallColor { get; set; }
    /// <summary>Ранги диван ва дигар чизҳои мулоим.</summary>
    public required string AccentColor { get; set; }
    public required string WoodColor { get; set; }
}

public class Vote : Entity { public int VariantId { get; set; } public Variant Variant { get; set; } = null!; public required string VoterName { get; set; } public int Stars { get; set; } public string? Comment { get; set; } }

public class ChatMessage : Entity { public int HomeId { get; set; } public Home Home { get; set; } = null!; public ChatRole Role { get; set; } public required string Text { get; set; } /// <summary>Ҳолати пеш аз фармон, барои «бекор кун».</summary>
    public string? UndoJson { get; set; } }
