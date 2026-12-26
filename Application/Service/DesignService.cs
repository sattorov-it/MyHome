using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;
using Domain.Planning;

namespace Application.Services;

public class DesignService(IVariantRepository variantRepository, IProductRepository productRepository, IMaterialRepository materialRepository, IThemeRepository themeRepository, ICurrentUserService currentUser) : IDesignService
{
    // Услуб: рангҳо, мавод ва мебели мувофиқ якбора гузошта мешаванд
    public async Task<ApiResponse<GetVariantDto>> ApplyThemeAsync(int variantId, string code)
    {
        var v = await OwnAsync(variantId);
        await SetThemeAsync(v, code);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    public async Task SetThemeAsync(Variant v, string code)
    {
        var theme = await themeRepository.GetByCodeAsync(code) ?? throw AppException.NotFound("Услуб");
        var materials = await materialRepository.GetByLevelAsync(v.Home.Budget);
        v.Theme = theme;
        foreach (var s in v.Spaces)
        {
            var wet = s.Kind is RoomKind.Bathroom or RoomKind.Kitchen;
            s.Floor = Pick(SurfaceKind.Floor, wet);
            s.Wall = Pick(SurfaceKind.Wall, s.Kind == RoomKind.Bathroom);
            s.WallColor = theme.WallColor;
            foreach (var p in s.Products) p.Color = Tint(p.Product, theme);
        }
        Material? Pick(SurfaceKind k, bool wet) => materials.Where(m => m.Surface == k).OrderBy(m => m.Name.Contains("Кошин") != wet).ThenBy(m => m.Id).FirstOrDefault();
    }

    // Ҳамаи хонаҳоро аз рӯи буҷет пур мекунад. Мебели пештара иваз мешавад
    public async Task<ApiResponse<GetVariantDto>> FurnishAsync(int variantId)
    {
        var v = await OwnAsync(variantId);
        var catalog = await productRepository.GetAllAsync();
        var openings = PlanService.Openings(v);
        foreach (var s in v.Spaces.Where(s => Furnisher.Sets.ContainsKey(s.Kind)))
        {
            s.Products.Clear();
            var items = Furnisher.Sets[s.Kind].Select(k => Best(catalog, k, v.Home.Budget)).OfType<Product>().ToList();
            foreach (var p in Furnisher.Arrange(PlanService.Box(s), openings, items.Select(ToItem).ToList()))
            {
                var product = items.First(i => i.Id == p.ProductId);
                s.Products.Add(new PlacedProduct { Product = product, X = p.X, Y = p.Y, Rotation = p.Rotation, Color = Tint(product, v.Theme) });
            }
        }
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    public async Task<ApiResponse<int>> AddProductAsync(int variantId, CreatePlacedProductDto dto)
    {
        var v = await OwnAsync(variantId);
        var s = v.Spaces.FirstOrDefault(x => x.Id == dto.SpaceId) ?? throw AppException.NotFound("Хона");
        var product = await productRepository.GetProductAsync(dto.ProductId) ?? throw AppException.NotFound("Мебел");
        var placed = dto.X is { } x0 && dto.Y is { } y0
            ? Checked(v, s, product, x0, y0, dto.Rotation, null)
            : FindPlace(v, s, product) ?? throw AppException.Bad($"Дар «{s.Name}» барои «{product.Name}» ҷой нест");
        placed.Color = dto.Color ?? Tint(product, v.Theme);
        s.Products.Add(placed);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<int>.Ok(placed.Id);
    }

    public async Task<ApiResponse<bool>> MoveProductAsync(int variantId, int placedId, UpdatePlacedProductDto dto)
    {
        var v = await OwnAsync(variantId);
        var (s, p) = Find(v, placedId);
        var n = Checked(v, s, p.Product, dto.X, dto.Y, dto.Rotation, p);
        (p.X, p.Y, p.Rotation, p.Color) = (n.X, n.Y, n.Rotation, dto.Color ?? p.Color);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> RemoveProductAsync(int variantId, int placedId)
    {
        var (s, p) = Find(await OwnAsync(variantId), placedId);
        s.Products.Remove(p);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> FinishSpaceAsync(int variantId, int spaceId, FinishSpaceDto dto)
    {
        var v = await OwnAsync(variantId);
        var s = v.Spaces.FirstOrDefault(x => x.Id == spaceId) ?? throw AppException.NotFound("Хона");
        if (dto.FloorId is { } f) s.Floor = await materialRepository.GetMaterialAsync(f, SurfaceKind.Floor) ?? throw AppException.NotFound("Маводи фарш");
        if (dto.WallId is { } w) s.Wall = await materialRepository.GetMaterialAsync(w, SurfaceKind.Wall) ?? throw AppException.NotFound("Маводи девор");
        s.WallColor = dto.WallColor ?? s.WallColor;
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<GetCostDto>> GetCostAsync(int variantId) => ApiResponse<GetCostDto>.Ok(Cost(await OwnAsync(variantId)));

    private async Task<Variant> OwnAsync(int id) =>
        await variantRepository.GetVariantAsync(id, currentUser.UserId) ?? throw AppException.NotFound("План");

    /// <summary>Нархи тахминии сохтмон барои 1 м², сомонӣ. Рақамҳои намунавӣ, на нархи расмӣ.</summary>
    private static readonly Dictionary<BudgetLevel, decimal> BuildPrice = new() { [BudgetLevel.Economy] = 1800, [BudgetLevel.Standard] = 2700, [BudgetLevel.Premium] = 4300 };

    public static GetCostDto Cost(Variant v)
    {
        var lines = new List<CostLineDto>();
        var area = v.Width * v.Depth;
        var land = v.Home.Kind == HomeKind.Land;
        var price = BuildPrice[v.Home.Budget] * (land ? 1 : .35m); // дар квартира танҳо таъмир
        lines.Add(Line("Сохтмон", land ? "Сохтани хона" : "Кори таъмир", Math.Round(area, 1), "м²", price, Math.Round((decimal)area * price)));
        foreach (var o in v.Outdoor)
        {
            var (name, m2) = o.Kind switch { OutdoorKind.Pool => ("Ҳавз", 2200m), OutdoorKind.Garage => ("Гараж", 1300m), _ => ("Айвон", 700m) };
            lines.Add(Line("Сохтмон", name, Math.Round(o.Width * o.Depth, 1), "м²", m2, Math.Round((decimal)(o.Width * o.Depth) * m2)));
        }
        foreach (var g in v.Spaces.Where(s => s.Floor is not null).GroupBy(s => s.Floor!)) Add("Фарш", g.Key, g.Sum(s => s.Area));
        foreach (var g in v.Spaces.Where(s => s.Wall is not null).GroupBy(s => s.Wall!)) Add("Девор", g.Key, g.Sum(s => WallArea(v, s)));
        foreach (var g in v.Spaces.SelectMany(s => s.Products).GroupBy(p => p.Product)) lines.Add(Line("Мебел", g.Key.Name, g.Count(), "дона", g.Key.Price, g.Count() * g.Key.Price));
        var build = lines.Where(l => l.Group == "Сохтмон").Sum(l => l.Sum);
        var total = lines.Sum(l => l.Sum);
        (string, int, int)[] stages = land ? [("Таҳкурсӣ", 22, 4), ("Деворҳо", 30, 6), ("Бом", 18, 3), ("Барқ, об ва гармӣ", 16, 4), ("Андова ва охиркорӣ", 14, 5)] : [("Вайрон ва тоза кардан", 15, 1), ("Барқ ва об", 35, 3), ("Андова ва охиркорӣ", 50, 4)];
        return new GetCostDto
        {
            Total = total,
            PerM2 = Math.Round(total / (decimal)area),
            Lines = lines,
            Stages = stages.Select(s => new BuildStageDto { Name = s.Item1, Percent = s.Item2, Sum = Math.Round(build * s.Item2 / 100), Weeks = s.Item3 }).ToList(),
            Note = "Ҳисоби тахминӣ бо нархҳои намунавӣ. Нархи ҳақиқиро аз усто ва мағоза пурсед."
        };

        void Add(string group, Material m, double m2) => lines.Add(Line(group, m.Name, Math.Round(m2, 1), "м²", m.PricePerM2, Math.Round((decimal)m2 * m.PricePerM2)));
    }

    /// <summary>Девори хона бе дару тиреза.</summary>
    private static double WallArea(Variant v, Space s)
    {
        const double e = .02;
        var holes = v.Openings.Where(o => o.Horizontal
                ? o.X > s.X && o.X < s.X + s.Width && (Math.Abs(o.Y - s.Y) < e || Math.Abs(o.Y - s.Y - s.Depth) < e)
                : o.Y > s.Y && o.Y < s.Y + s.Depth && (Math.Abs(o.X - s.X) < e || Math.Abs(o.X - s.X - s.Width) < e))
            .Sum(o => o.Length * (o.Kind == OpeningKind.Window ? 1.4 : 2.1));
        return Math.Max(0, 2 * (s.Width + s.Depth) * RoomRules.WallHeight - holes);
    }

    public static Product? Best(IEnumerable<Product> all, ProductKind kind, BudgetLevel level) => all.Where(p => p.Kind == kind).OrderBy(p => Math.Abs((int)p.Level - (int)level)).ThenBy(p => p.Id).FirstOrDefault();

    public static PlacedProduct? FindPlace(Variant v, Space s, Product product)
    {
        // Аввал чизҳои мавҷударо ҳамчун «банд» қайд мекунем
        var busy = s.Products.Select(p => Furnisher.Box(p.X, p.Y, p.Product.Width, p.Product.Depth, p.Rotation).Grow(-.006)).ToList();
        var openings = PlanService.Openings(v);
        var room = PlanService.Box(s);
        var it = ToItem(product);
        foreach (var p in Furnisher.Arrange(room, openings, [it]).Concat(Grid()))
            if (Furnisher.Check(room, openings, Furnisher.Box(p.X, p.Y, it.Width, it.Depth, p.Rotation), busy) is null)
                return new PlacedProduct { Product = product, X = p.X, Y = p.Y, Rotation = p.Rotation, Color = product.Color };
        return null;

        IEnumerable<FurnishPlace> Grid()
        {
            double w = it.Width, d = it.Depth;
            for (var x = w / 2; x <= room.W - w / 2 + 1e-9; x += .1) { yield return new(it.ProductId, Math.Round(x, 2), Math.Round(d / 2, 3), 0); yield return new(it.ProductId, Math.Round(x, 2), Math.Round(room.D - d / 2, 3), 180); }
            for (var y = w / 2; y <= room.D - w / 2 + 1e-9; y += .1) { yield return new(it.ProductId, Math.Round(d / 2, 3), Math.Round(y, 2), 90); yield return new(it.ProductId, Math.Round(room.W - d / 2, 3), Math.Round(y, 2), 270); }
        }
    }

    public static string Tint(Product p, Theme? t) => t is null ? p.Color : p.Kind switch
    {
        ProductKind.Sofa or ProductKind.Rug or ProductKind.Dastarkhan => t.AccentColor,
        ProductKind.Bed or ProductKind.KidsBed or ProductKind.Wardrobe or ProductKind.Nightstand or ProductKind.Desk or ProductKind.Bookshelf or ProductKind.CoffeeTable or ProductKind.DiningTable or ProductKind.KitchenCabinet => t.WoodColor,
        _ => p.Color
    };

    private static FurnishItem ToItem(Product p) => new(p.Id, p.Kind, p.Width, p.Depth, p.Height, Furnisher.StandsAtWall(p.Kind));
    private static (Space, PlacedProduct) Find(Variant v, int id) => v.Spaces.SelectMany(s => s.Products.Select(p => (s, p))).Where(x => x.p.Id == id).Select(x => ((Space, PlacedProduct)?)x).FirstOrDefault() ?? throw AppException.NotFound("Мебел");

    private static PlacedProduct Checked(Variant v, Space s, Product p, double x, double y, int rotation, PlacedProduct? self)
    {
        if (rotation is not (0 or 90 or 180 or 270)) throw AppException.Bad("Гардиш танҳо 0, 90, 180 ё 270 мешавад");
        var others = s.Products.Where(o => o != self).Select(o => Furnisher.Box(o.X, o.Y, o.Product.Width, o.Product.Depth, o.Rotation).Grow(-.006));
        if (Furnisher.Check(PlanService.Box(s), PlanService.Openings(v), Furnisher.Box(x, y, p.Width, p.Depth, rotation), others) is { } error) throw AppException.Bad(error);
        return new PlacedProduct { Product = p, X = Math.Round(x, 3), Y = Math.Round(y, 3), Rotation = rotation, Color = p.Color };
    }

    private static CostLineDto Line(string group, string name, double quantity, string unit, decimal price, decimal sum) =>
        new() { Group = group, Name = name, Quantity = quantity, Unit = unit, Price = price, Sum = sum };
}
