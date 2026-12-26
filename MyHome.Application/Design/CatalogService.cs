using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using MyHome.Application.Common;
using MyHome.Domain.Model;

namespace MyHome.Application.Design;

public record ProductSaveDto(ProductKind Kind, [Required, StringLength(80)] string Name, BudgetLevel Level, [Range(0.1, 5)] double Width, [Range(0.1, 5)] double Depth, [Range(0.01, 3)] double Height, [Required, RegularExpression("^#[0-9a-fA-F]{6}$")] string Color, [Range(0, 1000000)] decimal Price);
public record ProductDto(int Id, ProductKind Kind, string Name, BudgetLevel Level, double Width, double Depth, double Height, string Color, decimal Price);
public class ProductQuery : PageQuery { public ProductKind? Kind { get; set; } public BudgetLevel? Level { get; set; } public decimal? MaxPrice { get; set; } }
public record MaterialDto(int Id, SurfaceKind Surface, string Name, BudgetLevel Level, string Color, decimal PricePerM2);
public record ThemeDto(string Code, string Name, string WallColor, string AccentColor, string WoodColor);

public class CatalogService(IAppDbContext db, IMemoryCache cache)
{
    public Task<PagedList<ProductDto>> ProductsAsync(ProductQuery q)
    {
        var query = db.Products.AsNoTracking();
        if (q.Kind is { } k) query = query.Where(p => p.Kind == k);
        if (q.Level is { } l) query = query.Where(p => p.Level == l);
        if (q.MaxPrice is { } m) query = query.Where(p => p.Price <= m);
        return query.OrderBy(p => p.Kind).ThenBy(p => p.Price).ThenBy(p => p.Id).Select(p => new ProductDto(p.Id, p.Kind, p.Name, p.Level, p.Width, p.Depth, p.Height, p.Color, p.Price)).ToPagedAsync(q);
    }

    public async Task<List<MaterialDto>> MaterialsAsync() => (await cache.GetOrCreateAsync("materials", e =>
    {
        e.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(30);
        return db.Materials.AsNoTracking().OrderBy(m => m.Surface).ThenBy(m => m.PricePerM2).Select(m => new MaterialDto(m.Id, m.Surface, m.Name, m.Level, m.Color, m.PricePerM2)).ToListAsync();
    }))!;

    public async Task<List<ThemeDto>> ThemesAsync() => (await cache.GetOrCreateAsync("themes", e =>
    {
        e.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(30);
        return db.Themes.AsNoTracking().OrderBy(t => t.Id).Select(t => new ThemeDto(t.Code, t.Name, t.WallColor, t.AccentColor, t.WoodColor)).ToListAsync();
    }))!;

    public async Task<int> SaveProductAsync(int? id, ProductSaveDto d)
    {
        Product p;
        if (id is null) db.Products.Add(p = new Product { Name = d.Name, Color = d.Color });
        else p = await db.Products.FindAsync(id) ?? throw AppException.NotFound("Мебел");
        (p.Kind, p.Name, p.Level, p.Width, p.Depth, p.Height, p.Color, p.Price) = (d.Kind, d.Name.Trim(), d.Level, d.Width, d.Depth, d.Height, d.Color, d.Price);
        await db.SaveChangesAsync();
        return p.Id;
    }

    public async Task DeleteProductAsync(int id)
    {
        var p = await db.Products.FindAsync(id) ?? throw AppException.NotFound("Мебел");
        if (await db.PlacedProducts.AnyAsync(x => x.ProductId == id)) throw AppException.Conflict("Ин мебел дар лоиҳаҳо истифода мешавад");
        db.Products.Remove(p);
        await db.SaveChangesAsync();
    }
}
