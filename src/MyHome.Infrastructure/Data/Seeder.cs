using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MyHome.Domain.Model;
using MyHome.Infrastructure.Identity;

namespace MyHome.Infrastructure.Data;

/// <summary>Маълумоти аввал. Ҳамаи нархҳо НАМУНАВӢ ҳастанд, админ онҳоро иваз мекунад.</summary>
public class Seeder(AppDbContext db, UserManager<AppUser> users, RoleManager<IdentityRole<Guid>> roles)
{
    private const string DemoPassword = "demo123";

    public async Task RunAsync(bool demo)
    {
        await db.Database.MigrateAsync();
        foreach (var r in Roles.All)
            if (!await roles.RoleExistsAsync(r)) await roles.CreateAsync(new IdentityRole<Guid>(r));

        if (!await db.Themes.AnyAsync())
            db.Themes.AddRange(
                new Theme { Code = "modern", Name = "Замонавӣ", WallColor = "#f4f1ea", AccentColor = "#4b5d6b", WoodColor = "#a98660" },
                new Theme { Code = "classic", Name = "Классикӣ", WallColor = "#efe4d0", AccentColor = "#7c2f33", WoodColor = "#5b3620" },
                new Theme { Code = "national", Name = "Миллӣ", WallColor = "#f3ead8", AccentColor = "#a5282c", WoodColor = "#6f4324" },
                new Theme { Code = "scandi", Name = "Скандинавӣ", WallColor = "#fafafa", AccentColor = "#8fa39a", WoodColor = "#d8c09c" });

        if (!await db.Materials.AnyAsync())
            db.Materials.AddRange(
                M(SurfaceKind.Floor, "Линолеум", 0, "#c2a883", 60), M(SurfaceKind.Floor, "Кошини оддӣ", 0, "#cfcac2", 90), M(SurfaceKind.Floor, "Ламинат", 1, "#b38a5e", 130), M(SurfaceKind.Floor, "Кошини керамикӣ", 1, "#b9b4ac", 160),
                M(SurfaceKind.Floor, "Паркети дуб", 2, "#9a6f45", 420), M(SurfaceKind.Floor, "Кошини мармарӣ", 2, "#e8e4dd", 480),
                M(SurfaceKind.Wall, "Ранги оддӣ", 0, "#ffffff", 25), M(SurfaceKind.Wall, "Кошини сафед", 0, "#f5f5f5", 85), M(SurfaceKind.Wall, "Обои", 1, "#ede6da", 55), M(SurfaceKind.Wall, "Кошини деворӣ", 1, "#dfe5e6", 150),
                M(SurfaceKind.Wall, "Андоваи ороишӣ", 2, "#e6dccb", 170), M(SurfaceKind.Wall, "Кошини итолиёӣ", 2, "#d8d3ca", 390));

        if (!await db.Products.AnyAsync())
        {
            P(ProductKind.Sofa, "Диван", 2.1, .9, .85, "#7d8790", 2200); P(ProductKind.Tv, "Телевизор бо тумба", 1.5, .4, 1.2, "#1d1e20", 3000);
            P(ProductKind.CoffeeTable, "Мизча", 1.0, .6, .45, "#a98660", 450); P(ProductKind.Rug, "Қолин", 2.4, 1.7, .02, "#a5282c", 900);
            P(ProductKind.Fridge, "Яхдон", .6, .65, 1.85, "#d9dcde", 3800); P(ProductKind.Stove, "Плита", .6, .6, .9, "#3a3c40", 1900);
            P(ProductKind.Sink, "Дастшӯяки ошхона", .8, .6, .9, "#c9cdd0", 900); P(ProductKind.KitchenCabinet, "Ҷевони ошхона", 1.2, .6, .9, "#a98660", 1800);
            P(ProductKind.DiningTable, "Мизи хӯрокхӯрӣ", 1.2, .8, .75, "#a98660", 1300); P(ProductKind.Bed, "Кат", 1.6, 2.05, .9, "#a98660", 2600);
            P(ProductKind.Wardrobe, "Шкаф", 1.5, .6, 2.2, "#a98660", 2400); P(ProductKind.Nightstand, "Тумбочка", .45, .4, .5, "#a98660", 350);
            P(ProductKind.KidsBed, "Кати кӯдакона", .9, 1.9, .8, "#a98660", 1500); P(ProductKind.Desk, "Мизи корӣ", 1.2, .6, .75, "#a98660", 950);
            P(ProductKind.Bookshelf, "Рафи китоб", .8, .3, 1.9, "#a98660", 700); P(ProductKind.Toilet, "Унитаз", .38, .65, .8, "#ffffff", 900);
            P(ProductKind.Basin, "Дастшӯяк", .55, .45, .85, "#ffffff", 650); P(ProductKind.Shower, "Душ", .9, .9, 2.0, "#cfe3e8", 1700);
            P(ProductKind.Washer, "Мошини ҷомашӯӣ", .6, .55, .85, "#eceff1", 3200); P(ProductKind.ShoeRack, "Ҷевони пойафзол", .8, .3, .9, "#a98660", 500);
            P(ProductKind.Shelf, "Стеллаж", .9, .4, 1.8, "#9aa0a4", 400); P(ProductKind.Dastarkhan, "Дастархон бо кӯрпача", 2.4, 1.8, .3, "#a5282c", 1600);
        }
        await db.SaveChangesAsync();
        if (!demo || await users.Users.AnyAsync()) return;
        await User("Админ", "admin@myhome.tj", Roles.Admin);
        await User("Меҳмон", "demo@myhome.tj", Roles.User);

        static Material M(SurfaceKind s, string name, int level, string color, decimal price) => new() { Surface = s, Name = name, Level = (BudgetLevel)level, Color = color, PricePerM2 = price };
        // Ҳар чиз дар се буҷет: арзон, миёна ва премиум
        void P(ProductKind k, string name, double w, double d, double h, string color, decimal price)
        {
            foreach (var (level, suffix, f) in new[] { (BudgetLevel.Economy, "оддӣ", .65m), (BudgetLevel.Standard, "стандарт", 1m), (BudgetLevel.Premium, "премиум", 2.2m) })
                db.Products.Add(new Product { Kind = k, Name = $"{name} ({suffix})", Level = level, Width = w, Depth = d, Height = h, Color = color, Price = Math.Round(price * f / 10) * 10 });
        }
    }

    private async Task User(string name, string email, string role)
    {
        var u = new AppUser { Id = Guid.NewGuid(), FullName = name, UserName = email, Email = email };
        var r = await users.CreateAsync(u, DemoPassword);
        if (!r.Succeeded) throw new InvalidOperationException(string.Join("; ", r.Errors.Select(e => e.Description)));
        await users.AddToRoleAsync(u, role);
    }
}
