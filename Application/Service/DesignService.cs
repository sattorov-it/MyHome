using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;
using Domain.Planning;

namespace Application.Services;

public class DesignService(IVariantRepository variantRepository, IProductRepository productRepository, IMaterialRepository materialRepository, IThemeRepository themeRepository, ICurrentUserService currentUser, IBuildPriceRepository buildPriceRepository, PlanHistory history) : IDesignService
{
    // Стиль: цвета, материалы и подходящая мебель ставятся сразу
    public async Task<ApiResponse<GetVariantDto>> ApplyThemeAsync(int variantId, string code)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        await SetThemeAsync(v, code);
        if (await UpperOfAsync(v) is { } upper) await SetThemeAsync(await OwnAsync(upper.Id), code);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    public async Task SetThemeAsync(Variant v, string code)
    {
        var theme = await themeRepository.GetByCodeAsync(code) ?? throw AppException.NotFound("Стиль");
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
        Material? Pick(SurfaceKind k, bool wet) => materials.Where(m => m.Surface == k).OrderBy(m => m.Name.Contains("плитка", StringComparison.OrdinalIgnoreCase) != wet).ThenBy(m => m.Id).FirstOrDefault();
    }

    // Заполняет все комнаты по бюджету. Прежняя мебель заменяется
    public async Task<ApiResponse<GetVariantDto>> FurnishAsync(int variantId)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        var catalog = await productRepository.GetAllAsync();
        Fill(v, catalog);
        // вместе с 1 этажом расставляется мебель и на 2 этаже
        if (await UpperOfAsync(v) is { } upper) Fill(await OwnAsync(upper.Id), catalog);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    private static void Fill(Variant v, List<Product> catalog)
    {
        var openings = PlanService.Openings(v);
        foreach (var s in v.Spaces.Where(s => Furnisher.Sets.ContainsKey(s.Kind)))
        {
            s.Products.Clear();
            var items = Furnisher.SetFor(s.Kind, s.Area).Select(k => Best(catalog, k, v.Home.Budget)).OfType<Product>().ToList();
            foreach (var p in Furnisher.Arrange(PlanService.Box(s), openings, items.Select(ToItem).ToList()))
            {
                var product = items.First(i => i.Id == p.ProductId);
                s.Products.Add(new PlacedProduct { Product = product, X = p.X, Y = p.Y, Rotation = p.Rotation, Color = Tint(product, v.Theme) });
            }
        }
    }

    public async Task<ApiResponse<int>> AddProductAsync(int variantId, CreatePlacedProductDto dto)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        var s = v.Spaces.FirstOrDefault(x => x.Id == dto.SpaceId) ?? throw AppException.NotFound("Комната");
        var product = await productRepository.GetProductAsync(dto.ProductId) ?? throw AppException.NotFound("Мебель");
        var placed = dto.X is { } x0 && dto.Y is { } y0
            ? OffStair(await StairZoneAsync(v), s, Checked(v, s, product, x0, y0, dto.Rotation, null))
            : FindPlace(v, s, product, await StairZoneAsync(v)) ?? throw AppException.Bad($"В комнате «{s.Name}» нет места для «{product.Name}»");
        placed.Color = dto.Color ?? Tint(product, v.Theme);
        s.Products.Add(placed);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<int>.Ok(placed.Id);
    }

    public async Task<ApiResponse<bool>> MoveProductAsync(int variantId, int placedId, UpdatePlacedProductDto dto)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        var (s, p) = Find(v, placedId);
        var target = dto.SpaceId is { } id ? v.Spaces.FirstOrDefault(x => x.Id == id) ?? throw AppException.NotFound("Комната") : s;
        var n = OffStair(await StairZoneAsync(v), target, Checked(v, target, p.Product, dto.X, dto.Y, dto.Rotation, p));
        if (target != s)
        {
            s.Products.Remove(p);
            target.Products.Add(p);
        }
        (p.X, p.Y, p.Rotation, p.Color) = (n.X, n.Y, n.Rotation, dto.Color ?? p.Color);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> RemoveProductAsync(int variantId, int placedId)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        var (s, p) = Find(v, placedId);
        s.Products.Remove(p);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    // убирает всю мебель, и на 2 этаже тоже
    public async Task<ApiResponse<bool>> ClearAsync(int variantId)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        foreach (var s in v.Spaces) s.Products.Clear();
        if (await UpperOfAsync(v) is { } upper)
            foreach (var s in (await OwnAsync(upper.Id)).Spaces) s.Products.Clear();
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> FinishSpaceAsync(int variantId, int spaceId, FinishSpaceDto dto)
    {
        var v = await OwnAsync(variantId);
        await history.RememberAsync(v);
        var s = v.Spaces.FirstOrDefault(x => x.Id == spaceId) ?? throw AppException.NotFound("Комната");
        if (dto.FloorId is { } f) s.Floor = await materialRepository.GetMaterialAsync(f, SurfaceKind.Floor) ?? throw AppException.NotFound("Материал пола");
        if (dto.WallId is { } w) s.Wall = await materialRepository.GetMaterialAsync(w, SurfaceKind.Wall) ?? throw AppException.NotFound("Материал стен");
        s.WallColor = dto.WallColor ?? s.WallColor;
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<GetCostDto>> GetCostAsync(int variantId)
    {
        var v = await OwnAsync(variantId);
        return ApiResponse<GetCostDto>.Ok(await CostAsync(v));
    }

    /// <summary>Смета дома вместе со 2 этажом по ценам администратора.</summary>
    public async Task<GetCostDto> CostAsync(Variant v)
    {
        var level = v.Home.Budget;
        var buildPrice = (await buildPriceRepository.GetAllAsync()).FirstOrDefault(x => x.Level == level)?.Price ?? BuildPrice.Defaults[level];
        return Cost(v, buildPrice, await UpperOfAsync(v));
    }

    /// <summary>План 2 этажа над этим вариантом, если он есть.</summary>
    public async Task<Variant?> UpperOfAsync(Variant v) =>
        v.Floor != 1 ? null : (await variantRepository.GetByHomeAsync(v.HomeId)).FirstOrDefault(x => x.Floor == 2 && x.Number == v.Number);

    private async Task<Rect?> StairZoneAsync(Variant v)
    {
        var other = (await variantRepository.GetByHomeAsync(v.HomeId)).FirstOrDefault(x => x.Number == v.Number && x.Floor != v.Floor);
        if (other is null) return null;
        var (ground, upper) = v.Floor == 1 ? (v, other) : (other, v);
        return StairFinder.Find(PlanService.ToStairFloor(ground), PlanService.ToStairFloor(upper)) is { } stair ? StairFinder.Zone(stair) : null;
    }

    private static PlacedProduct OffStair(Rect? stair, Space s, PlacedProduct p)
    {
        var box = Furnisher.Box(p.X, p.Y, p.Product.Width, p.Product.Depth, p.Rotation);
        if (stair is { } zone && zone.Overlaps(new Rect(s.X + box.X, s.Y + box.Y, box.W, box.D))) throw AppException.Bad("Здесь лестница");
        return p;
    }

    private async Task<Variant> OwnAsync(int id) =>
        await variantRepository.GetVariantAsync(id, currentUser.UserId) ?? throw AppException.NotFound("План");

    /// <summary>Лестница на 2 этаж, сомони.</summary>
    private static readonly Dictionary<BudgetLevel, decimal> StairPrice = new() { [BudgetLevel.Economy] = 6000, [BudgetLevel.Standard] = 12000, [BudgetLevel.Premium] = 25000 };

    public static GetCostDto Cost(Variant v, decimal buildPrice, Variant? upper = null)
    {
        var lines = new List<CostLineDto>();
        var area = v.Width * v.Depth;
        var land = v.Home.Kind == HomeKind.Land;
        var price = buildPrice * (land ? 1 : .35m); // в квартире только ремонт
        lines.Add(Line("Стройка", land ? "Строительство дома" : "Ремонтные работы", Math.Round(area, 1), "м²", price, Math.Round((decimal)area * price)));
        var spaces = v.Spaces.Select(s => (Plan: v, Space: s)).ToList();
        if (upper is not null)
        {
            var area2 = upper.Width * upper.Depth;
            lines.Add(Line("Стройка", "2 этаж", Math.Round(area2, 1), "м²", price, Math.Round((decimal)area2 * price)));
            lines.Add(Line("Стройка", "Лестница", 1, "шт.", StairPrice[v.Home.Budget], StairPrice[v.Home.Budget]));
            spaces.AddRange(upper.Spaces.Select(s => (Plan: upper, Space: s)));
            area += area2;
        }
        foreach (var o in v.Outdoor)
        {
            var (name, m2) = o.Kind switch { OutdoorKind.Pool => ("Бассейн", 2200m), OutdoorKind.Garage => ("Гараж", 1300m), _ => ("Терраса", 700m) };
            lines.Add(Line("Стройка", name, Math.Round(o.Width * o.Depth, 1), "м²", m2, Math.Round((decimal)(o.Width * o.Depth) * m2)));
        }
        foreach (var g in spaces.Where(x => x.Space.Floor is not null).GroupBy(x => x.Space.Floor!.Id)) Add("Пол", g.First().Space.Floor!, g.Sum(x => x.Space.Area));
        foreach (var g in spaces.Where(x => x.Space.Wall is not null).GroupBy(x => x.Space.Wall!.Id)) Add("Стены", g.First().Space.Wall!, g.Sum(x => WallArea(x.Plan, x.Space)));
        foreach (var g in spaces.SelectMany(x => x.Space.Products).GroupBy(p => p.Product.Id).Select(g => (Key: g.First().Product, Items: g.ToList()))) lines.Add(Line("Мебель", g.Key.Name, g.Items.Count, "шт.", g.Key.Price, g.Items.Count * g.Key.Price));
        var build = lines.Where(l => l.Group == "Стройка").Sum(l => l.Sum);
        var total = lines.Sum(l => l.Sum);
        (string, int, int)[] stages = land ? [("Фундамент", 22, 4), ("Стены", 30, 6), ("Крыша", 18, 3), ("Свет, вода и отопление", 16, 4), ("Штукатурка и отделка", 14, 5)] : [("Демонтаж и уборка", 15, 1), ("Свет и вода", 35, 3), ("Штукатурка и отделка", 50, 4)];
        return new GetCostDto
        {
            Total = total,
            PerM2 = Math.Round(total / (decimal)area),
            Lines = lines,
            Stages = stages.Select(s => new BuildStageDto { Name = s.Item1, Percent = s.Item2, Sum = Math.Round(build * s.Item2 / 100), Weeks = s.Item3 }).ToList(),
            Note = "Примерный расчёт по условным ценам. Настоящие цены узнайте у мастера и в магазине."
        };

        void Add(string group, Material m, double m2) => lines.Add(Line(group, m.Name, Math.Round(m2, 1), "м²", m.PricePerM2, Math.Round((decimal)m2 * m.PricePerM2)));
    }

    /// <summary>Стены комнаты без дверей и окон.</summary>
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

    public static PlacedProduct? FindPlace(Variant v, Space s, Product product, Rect? blocked = null)
    {
        // Сначала отмечаем имеющиеся предметы как «занято»
        var busy = s.Products.Select(p => Furnisher.Box(p.X, p.Y, p.Product.Width, p.Product.Depth, p.Rotation).Grow(-.006)).ToList();
        var openings = PlanService.Openings(v);
        var room = PlanService.Box(s);
        // новая вещь не должна закрывать проход к той, что уже стоит
        busy.AddRange(s.Products.Where(p => Furnisher.StandsAtWall(p.Product.Kind))
            .Select(p => Furnisher.FrontZone(Furnisher.Box(p.X, p.Y, p.Product.Width, p.Product.Depth, p.Rotation), p.Rotation, .5)));
        // место лестницы тоже занято (координаты внутри комнаты)
        if (blocked is { } b) busy.Add(new Rect(b.X - room.X, b.Y - room.Y, b.W, b.D));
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
    private static (Space, PlacedProduct) Find(Variant v, int id) => v.Spaces.SelectMany(s => s.Products.Select(p => (s, p))).Where(x => x.p.Id == id).Select(x => ((Space, PlacedProduct)?)x).FirstOrDefault() ?? throw AppException.NotFound("Мебель");

    private static PlacedProduct Checked(Variant v, Space s, Product p, double x, double y, int rotation, PlacedProduct? self)
    {
        if (rotation is not (0 or 90 or 180 or 270)) throw AppException.Bad("Поворот может быть только 0, 90, 180 или 270");
        var others = s.Products.Where(o => o != self).Select(o => Furnisher.Box(o.X, o.Y, o.Product.Width, o.Product.Depth, o.Rotation).Grow(-.006));
        if (Furnisher.Check(PlanService.Box(s), PlanService.Openings(v), Furnisher.Box(x, y, p.Width, p.Depth, rotation), others) is { } error) throw AppException.Bad(error);
        return new PlacedProduct { Product = p, X = Math.Round(x, 3), Y = Math.Round(y, 3), Rotation = rotation, Color = p.Color };
    }

    private static CostLineDto Line(string group, string name, double quantity, string unit, decimal price, decimal sum) =>
        new() { Group = group, Name = name, Quantity = quantity, Unit = unit, Price = price, Sum = sum };
}
