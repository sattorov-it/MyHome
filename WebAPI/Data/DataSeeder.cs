using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Domain.Models;
using Infrastructure.Data;

namespace WebAPI.Data;

/// <summary>Начальные данные. Все цены ПРИМЕРНЫЕ, админ их меняет.</summary>
public class DataSeeder(ApplicationDbContext db, UserManager<AppUser> users, IServiceProvider services, IConfiguration config)
{
    private const string DemoPassword = "demo123";
    private const string OldAdmin = "admin@myhome.tj";

    public async Task RunAsync(bool demo)
    {
        await db.Database.MigrateAsync();
        await RoleSeeder.SeedAsync(services);

        if (!await db.Themes.AnyAsync())
            db.Themes.AddRange(
                new Theme { Code = "modern", Name = "Современный", WallColor = "#f4f1ea", AccentColor = "#4b5d6b", WoodColor = "#a98660" },
                new Theme { Code = "classic", Name = "Классический", WallColor = "#efe4d0", AccentColor = "#7c2f33", WoodColor = "#5b3620" },
                new Theme { Code = "national", Name = "Национальный", WallColor = "#f3ead8", AccentColor = "#a5282c", WoodColor = "#6f4324" },
                new Theme { Code = "scandi", Name = "Скандинавский", WallColor = "#fafafa", AccentColor = "#8fa39a", WoodColor = "#d8c09c" });

        if (!await db.Materials.AnyAsync())
            db.Materials.AddRange(
                M(SurfaceKind.Floor, "Линолеум", 0, "#c2a883", 60), M(SurfaceKind.Floor, "Плитка обычная", 0, "#cfcac2", 90), M(SurfaceKind.Floor, "Ламинат", 1, "#b38a5e", 130), M(SurfaceKind.Floor, "Керамическая плитка", 1, "#b9b4ac", 160),
                M(SurfaceKind.Floor, "Дубовый паркет", 2, "#9a6f45", 420), M(SurfaceKind.Floor, "Мраморная плитка", 2, "#e8e4dd", 480),
                M(SurfaceKind.Wall, "Обычная краска", 0, "#ffffff", 25), M(SurfaceKind.Wall, "Белая плитка", 0, "#f5f5f5", 85), M(SurfaceKind.Wall, "Обои", 1, "#ede6da", 55), M(SurfaceKind.Wall, "Настенная плитка", 1, "#dfe5e6", 150),
                M(SurfaceKind.Wall, "Декоративная штукатурка", 2, "#e6dccb", 170), M(SurfaceKind.Wall, "Итальянская плитка", 2, "#d8d3ca", 390));

        if (!await db.Products.AnyAsync())
        {
            P(ProductKind.Sofa, "Диван", 2.1, .9, .85, "#7d8790", 2200); P(ProductKind.Tv, "Телевизор с тумбой", 1.5, .4, 1.2, "#1d1e20", 3000);
            P(ProductKind.CoffeeTable, "Журнальный столик", 1.0, .6, .45, "#a98660", 450); P(ProductKind.Rug, "Ковёр", 2.4, 1.7, .02, "#a5282c", 900);
            P(ProductKind.Fridge, "Холодильник", .6, .65, 1.85, "#d9dcde", 3800); P(ProductKind.Stove, "Плита", .6, .6, .9, "#3a3c40", 1900);
            P(ProductKind.Sink, "Кухонная мойка", .8, .6, .9, "#c9cdd0", 900); P(ProductKind.KitchenCabinet, "Кухонный шкаф", 1.2, .6, .9, "#a98660", 1800);
            P(ProductKind.DiningTable, "Обеденный стол", 1.2, .8, .75, "#a98660", 1300); P(ProductKind.Bed, "Кровать", 1.6, 2.05, .9, "#a98660", 2600);
            P(ProductKind.Wardrobe, "Шкаф", 1.5, .6, 2.2, "#a98660", 2400); P(ProductKind.Nightstand, "Тумбочка", .45, .4, .5, "#a98660", 350);
            P(ProductKind.KidsBed, "Детская кровать", .9, 1.9, .8, "#a98660", 1500); P(ProductKind.Desk, "Рабочий стол", 1.2, .6, .75, "#a98660", 950);
            P(ProductKind.Bookshelf, "Книжная полка", .8, .3, 1.9, "#a98660", 700); P(ProductKind.Toilet, "Унитаз", .38, .65, .8, "#ffffff", 900);
            P(ProductKind.Basin, "Раковина", .55, .45, .85, "#ffffff", 650); P(ProductKind.Shower, "Душ", .9, .9, 2.0, "#cfe3e8", 1700);
            P(ProductKind.Washer, "Стиральная машина", .6, .55, .85, "#eceff1", 3200); P(ProductKind.ShoeRack, "Обувная полка", .8, .3, .9, "#a98660", 500);
            P(ProductKind.Shelf, "Стеллаж", .9, .4, 1.8, "#9aa0a4", 400); P(ProductKind.Dastarkhan, "Дастархан с курпачами", 2.4, 1.8, .3, "#a5282c", 1600);
        }
        // Спортивные вещи добавляются отдельно: в старой базе остальная мебель уже есть
        if (!await db.Products.AnyAsync(p => p.Kind == ProductKind.Treadmill))
        {
            P(ProductKind.Treadmill, "Беговая дорожка", .8, 1.7, 1.4, "#2b2f36", 5500); P(ProductKind.ExerciseBike, "Велотренажёр", .55, 1.1, 1.2, "#c0392b", 2500);
            P(ProductKind.BenchPress, "Скамья со штангой", 1.6, 1.3, 1.2, "#34495e", 2800); P(ProductKind.DumbbellRack, "Стойка с гантелями", 1.2, .5, .9, "#3d4148", 1800);
            P(ProductKind.PunchingBag, "Боксёрская груша", .8, .8, 2.0, "#a5282c", 1200); P(ProductKind.YogaMat, "Коврик для йоги", .6, 1.7, .02, "#7a5bb5", 150);
            P(ProductKind.PullUpBar, "Турник", 1.2, .6, 2.3, "#555b63", 900); P(ProductKind.TennisTable, "Теннисный стол", 1.5, 2.7, .76, "#1f7a4d", 3500);
        }
        await db.SaveChangesAsync();
        // Администратор один: он создаётся из переменных Admin__Email и Admin__Password
        var email = config["Admin:Email"];
        var password = config["Admin:Password"];
        if (!string.IsNullOrWhiteSpace(email) && !string.IsNullOrWhiteSpace(password))
        {
            if (await users.FindByEmailAsync(email) is null)
                await User("Админ", email, Roles.Admin, password);

            // удаляем старого администратора
            var old = await users.FindByEmailAsync(OldAdmin);
            if (old is not null && !email.Equals(OldAdmin, StringComparison.OrdinalIgnoreCase))
                await users.DeleteAsync(old);
        }

        if (!demo || await users.FindByEmailAsync("demo@myhome.tj") is not null) return;
        await User("Гость", "demo@myhome.tj", Roles.User, DemoPassword);

        static Material M(SurfaceKind s, string name, int level, string color, decimal price) => new() { Surface = s, Name = name, Level = (BudgetLevel)level, Color = color, PricePerM2 = price };
        // Каждая вещь в трёх бюджетах: дешёвый, средний и премиум
        void P(ProductKind k, string name, double w, double d, double h, string color, decimal price)
        {
            foreach (var (level, suffix, f) in new[] { (BudgetLevel.Economy, "эконом", .65m), (BudgetLevel.Standard, "стандарт", 1m), (BudgetLevel.Premium, "премиум", 2.2m) })
                db.Products.Add(new Product { Kind = k, Name = $"{name} ({suffix})", Level = level, Width = w, Depth = d, Height = h, Color = color, Price = Math.Round(price * f / 10) * 10 });
        }
    }

    private async Task User(string name, string email, string role, string password)
    {
        var u = new AppUser { Id = Guid.NewGuid(), FullName = name, UserName = email, Email = email };
        var r = await users.CreateAsync(u, password);
        if (!r.Succeeded) throw new InvalidOperationException(string.Join("; ", r.Errors.Select(e => e.Description)));
        await users.AddToRoleAsync(u, role);
    }
}
