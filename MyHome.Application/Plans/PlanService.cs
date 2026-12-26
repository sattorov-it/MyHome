using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using MyHome.Application.Common;
using MyHome.Domain.Model;
using MyHome.Domain.Planning;

namespace MyHome.Application.Plans;

public record ProductPlaceDto(int Id, int ProductId, ProductKind Kind, string Name, double X, double Y, int Rotation, double Width, double Depth, double Height, string Color);
public record SpaceDto(int Id, RoomKind Kind, string Name, double X, double Y, double Width, double Depth, double Area, double SunHours, string? Floor, string? FloorColor, string? Wall, string WallColor, List<ProductPlaceDto> Products);
public record OpeningDto(OpeningKind Kind, double X, double Y, double Length, bool Horizontal);
public record OutdoorDto(OutdoorKind Kind, double X, double Y, double Width, double Depth);
public record VariantDto(int Id, int Number, double Width, double Depth, double HouseArea, double PlotWidth, double PlotDepth, double HouseX, double HouseY, double GardenArea, int SunScore, int ComfortScore, string? Theme, List<SpaceDto> Spaces, List<OpeningDto> Openings, List<OutdoorDto> Outdoor)
{
    public static VariantDto From(Variant v) => new(v.Id, v.Number, v.Width, v.Depth, Math.Round(v.Width * v.Depth, 1), v.PlotWidth, v.PlotDepth, v.HouseX, v.HouseY,
        Math.Round(v.PlotWidth * v.PlotDepth - v.Width * v.Depth - v.Outdoor.Sum(o => o.Width * o.Depth), 1), v.SunScore, v.ComfortScore, v.Theme?.Name,
        v.Spaces.OrderBy(s => s.Y).ThenBy(s => s.X).Select(s => new SpaceDto(s.Id, s.Kind, s.Name, s.X, s.Y, s.Width, s.Depth, s.Area, s.SunHours, s.Floor?.Name, s.Floor?.Color, s.Wall?.Name, s.WallColor,
            s.Products.OrderBy(p => p.Id).Select(p => new ProductPlaceDto(p.Id, p.ProductId, p.Product.Kind, p.Product.Name, p.X, p.Y, p.Rotation, p.Product.Width, p.Product.Depth, p.Product.Height, p.Color)).ToList())).ToList(),
        v.Openings.Select(o => new OpeningDto(o.Kind, o.X, o.Y, o.Length, o.Horizontal)).ToList(), v.Outdoor.Select(o => new OutdoorDto(o.Kind, o.X, o.Y, o.Width, o.Depth)).ToList());
}
/// <summary>LeftSpaceId: хонае, ки девори росташ мекӯчад. ShiftM: мусбат ба рост, манфӣ ба чап.</summary>
public record MoveWallDto(int LeftSpaceId, [Range(-5, 5)] double ShiftM);
public record RenameDto([Required, StringLength(40)] string Name);

public class PlanService(IAppDbContext db, ICurrentUser me)
{
    public async Task<List<VariantDto>> GenerateAsync(int homeId)
    {
        var home = await db.Homes.Include(h => h.Rooms).Include(h => h.Variants).FirstOrDefaultAsync(h => h.Id == homeId && h.OwnerId == me.Id) ?? throw AppException.NotFound("Лоиҳа");
        var answer = HousePlanner.Create(new PlanRequest(home.Kind, home.AreaM2, home.PlotRatio, home.Facade, home.Rooms.ToDictionary(r => r.Kind, r => r.Count), home.Pool, home.Garage, home.Terrace));
        if (answer.Plans.Count == 0)
            throw AppException.Bad(answer.Suggestion is { } k ? $"Ин қадар хона намеғунҷад. Маслиҳат: як «{RoomRules.All[k].Name}» кам кунед."
                : answer.NeededArea is { } a ? $"Ин қадар хона намеғунҷад. Барои онҳо тақрибан {a} м² лозим аст." : "Барои ин андоза план сохта нашуд");
        home.Variants.Clear();
        home.ChosenVariantId = null;
        home.Variants.AddRange(answer.Plans.Select((p, i) => ToEntity(p, i + 1)));
        await db.SaveChangesAsync();
        return await ListAsync(homeId);
    }

    public async Task<List<VariantDto>> ListAsync(int homeId)
    {
        var list = await Full(db.Variants).AsNoTracking().Where(v => v.HomeId == homeId && v.Home.OwnerId == me.Id).OrderBy(v => v.Number).ToListAsync();
        return list.Select(VariantDto.From).ToList();
    }

    public async Task<VariantDto> GetAsync(int id) => VariantDto.From(await OwnAsync(id));

    public async Task ChooseAsync(int id) { var v = await OwnAsync(id); v.Home.ChosenVariantId = id; await db.SaveChangesAsync(); }

    public async Task RenameAsync(int id, int spaceId, RenameDto dto)
    {
        var v = await OwnAsync(id);
        (v.Spaces.FirstOrDefault(s => s.Id == spaceId) ?? throw AppException.NotFound("Хона")).Name = dto.Name.Trim();
        await db.SaveChangesAsync();
    }

    /// <summary>Девори байни ду ҳамсояро мекӯчонад. Қоидаҳои ҳадди ақал ҳамонанд, ки ҳангоми сохтан буданд.</summary>
    public async Task<VariantDto> MoveWallAsync(int id, MoveWallDto dto)
    {
        var v = await OwnAsync(id);
        var left = v.Spaces.FirstOrDefault(s => s.Id == dto.LeftSpaceId && s.Kind != RoomKind.Corridor) ?? throw AppException.NotFound("Хона");
        var right = v.Spaces.FirstOrDefault(s => s != left && Math.Abs(s.Y - left.Y) < .02 && Math.Abs(s.X - (left.X + left.Width)) < .02 && s.Kind != RoomKind.Corridor) ?? throw AppException.Bad("Ин девори берунӣ аст, онро кӯчондан мумкин нест");
        var shift = Math.Round(dto.ShiftM, 2);
        foreach (var (s, w) in new[] { (left, left.Width + shift), (right, right.Width - shift) })
        {
            var r = RoomRules.All[s.Kind];
            if (w < r.MinWidth - 1e-9 || w * s.Depth < r.MinArea - 1e-9) throw AppException.Bad($"«{s.Name}» аз ҳад хурд мешавад: ҳадди ақал {r.MinArea} м² ва бараш {r.MinWidth} м");
            if (Math.Max(w / s.Depth, s.Depth / w) > r.MaxAspect + 1e-9) throw AppException.Bad($"«{s.Name}» аз ҳад дароз ва танг мешавад");
        }
        left.Width = Math.Round(left.Width + shift, 2);
        right.X = Math.Round(right.X + shift, 2);
        right.Width = Math.Round(right.Width - shift, 2);
        // Дару тирезаҳо аз нав ҳисоб мешаванд, мебели ин ду хона дигар мувофиқ нест
        v.Openings.Clear();
        v.Openings.AddRange(HousePlanner.Openings(ToPlanned(v), v.Width).Select(ToEntity));
        left.Products.Clear();
        right.Products.Clear();
        await db.SaveChangesAsync();
        return VariantDto.From(v);
    }

    public async Task<Variant> OwnAsync(int id) => await Full(db.Variants).Include(v => v.Home).FirstOrDefaultAsync(v => v.Id == id && v.Home.OwnerId == me.Id) ?? throw AppException.NotFound("План");

    public static IQueryable<Variant> Full(IQueryable<Variant> q) => q.Include(v => v.Theme).Include(v => v.Openings).Include(v => v.Outdoor).Include(v => v.Spaces).ThenInclude(s => s.Floor)
        .Include(v => v.Spaces).ThenInclude(s => s.Wall).Include(v => v.Spaces).ThenInclude(s => s.Products).ThenInclude(p => p.Product);

    public static List<PlannedRoom> ToPlanned(Variant v)
    {
        var corridorY = v.Spaces.First(s => s.Kind == RoomKind.Corridor).Y;
        return v.Spaces.OrderBy(s => s.X).Select(s => new PlannedRoom(s.Kind, Box(s), s.Y < corridorY, s.SunHours)).ToList();
    }
    public static List<PlannedOpening> Openings(Variant v) => v.Openings.Select(o => new PlannedOpening(o.Kind, o.X, o.Y, o.Length, o.Horizontal)).ToList();
    public static Rect Box(Space s) => new(s.X, s.Y, s.Width, s.Depth);
    private static Opening ToEntity(PlannedOpening o) => new() { Kind = o.Kind, X = o.X, Y = o.Y, Length = o.Length, Horizontal = o.Horizontal };

    private static Variant ToEntity(Plan p, int number)
    {
        var same = p.Rooms.GroupBy(r => r.Kind).ToDictionary(g => g.Key, g => g.Count());
        var used = new Dictionary<RoomKind, int>();
        string Name(RoomKind k)
        {
            var name = k == RoomKind.Corridor ? "Коридор" : RoomRules.All[k].Name;
            used[k] = used.GetValueOrDefault(k) + 1;
            return same[k] > 1 ? $"{name} {used[k]}" : name;
        }
        return new Variant
        {
            Number = number, Width = p.Width, Depth = p.Depth, PlotWidth = p.PlotWidth, PlotDepth = p.PlotDepth, HouseX = p.House.X, HouseY = p.House.Y, SunScore = p.SunScore, ComfortScore = p.ComfortScore,
            Spaces = p.Rooms.Select(r => new Space { Kind = r.Kind, Name = Name(r.Kind), X = r.Box.X, Y = r.Box.Y, Width = r.Box.W, Depth = r.Box.D, SunHours = r.SunHours }).ToList(),
            Openings = p.Openings.Select(ToEntity).ToList(),
            Outdoor = p.Outdoor.Select(o => new OutdoorItem { Kind = o.Kind, X = o.Box.X, Y = o.Box.Y, Width = o.Box.W, Depth = o.Box.D }).ToList()
        };
    }
}
