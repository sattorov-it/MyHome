using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using MyHome.Application.Common;
using MyHome.Domain.Model;
using MyHome.Infrastructure.Identity;

namespace MyHome.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>(options), IAppDbContext
{
    public DbSet<Home> Homes => Set<Home>();
    public DbSet<Variant> Variants => Set<Variant>();
    public DbSet<Space> Spaces => Set<Space>();
    public DbSet<Material> Materials => Set<Material>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<PlacedProduct> PlacedProducts => Set<PlacedProduct>();
    public DbSet<Theme> Themes => Set<Theme>();
    public DbSet<Vote> Votes => Set<Vote>();
    public DbSet<ChatMessage> Messages => Set<ChatMessage>();

    protected override void ConfigureConventions(ModelConfigurationBuilder c)
    {
        c.Properties<decimal>().HavePrecision(14, 2);
        c.Properties<string>().HaveMaxLength(300);
        // Enum-ҳо дар база ҳамчун матн, то ҷадвалҳоро хондан осон бошад
        c.Properties<HomeKind>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<Side>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<BudgetLevel>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<RoomKind>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<OpeningKind>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<OutdoorKind>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<SurfaceKind>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<ProductKind>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<ChatRole>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Entity<Home>(e =>
        {
            e.ToTable("homes", t => t.HasCheckConstraint("ck_home_area", "\"AreaM2\" > 0"));
            e.HasOne<AppUser>().WithMany().HasForeignKey(h => h.OwnerId);
            e.HasIndex(h => h.OwnerId);
            e.HasIndex(h => h.ShareCode).IsUnique();
            // Variant ба Home ва Home ба Variant ишора мекунад, бинобар ин ChosenVariantId бе FK мемонад
        });
        b.Entity<RoomWish>(e => { e.ToTable("room_wishes"); e.HasOne(r => r.Home).WithMany(h => h.Rooms).HasForeignKey(r => r.HomeId); e.HasIndex(r => new { r.HomeId, r.Kind }).IsUnique(); });
        b.Entity<Variant>(e =>
        {
            e.ToTable("variants");
            e.HasOne(v => v.Home).WithMany(h => h.Variants).HasForeignKey(v => v.HomeId);
            e.HasOne(v => v.Theme).WithMany().HasForeignKey(v => v.ThemeId).OnDelete(DeleteBehavior.SetNull);
            e.HasIndex(v => new { v.HomeId, v.Number });
        });
        b.Entity<Space>(e =>
        {
            e.ToTable("spaces", t => t.HasCheckConstraint("ck_space_size", "\"Width\" > 0 AND \"Depth\" > 0"));
            e.HasOne(s => s.Variant).WithMany(v => v.Spaces).HasForeignKey(s => s.VariantId);
            e.HasOne(s => s.Floor).WithMany().HasForeignKey(s => s.FloorId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.Wall).WithMany().HasForeignKey(s => s.WallId).OnDelete(DeleteBehavior.Restrict);
            e.Ignore(s => s.Area);
        });
        b.Entity<Opening>(e => { e.ToTable("openings"); e.HasOne(o => o.Variant).WithMany(v => v.Openings).HasForeignKey(o => o.VariantId); });
        b.Entity<OutdoorItem>(e => { e.ToTable("outdoor_items"); e.HasOne(o => o.Variant).WithMany(v => v.Outdoor).HasForeignKey(o => o.VariantId); });
        b.Entity<Material>(e => { e.ToTable("materials"); e.HasIndex(m => m.Name).IsUnique(); });
        b.Entity<Product>(e => { e.ToTable("products"); e.HasIndex(p => new { p.Kind, p.Level }); });
        b.Entity<PlacedProduct>(e =>
        {
            e.ToTable("placed_products");
            e.HasOne(p => p.Space).WithMany(s => s.Products).HasForeignKey(p => p.SpaceId);
            e.HasOne(p => p.Product).WithMany().HasForeignKey(p => p.ProductId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<Theme>(e => { e.ToTable("themes"); e.HasIndex(t => t.Code).IsUnique(); });
        b.Entity<Vote>(e =>
        {
            e.ToTable("votes", t => t.HasCheckConstraint("ck_vote_stars", "\"Stars\" BETWEEN 1 AND 5"));
            e.HasOne(v => v.Variant).WithMany(v => v.Votes).HasForeignKey(v => v.VariantId);
            e.HasIndex(v => new { v.VariantId, v.VoterName }).IsUnique();
        });
        b.Entity<ChatMessage>(e =>
        {
            e.ToTable("chat_messages");
            e.HasOne(m => m.Home).WithMany(h => h.Messages).HasForeignKey(m => m.HomeId);
            e.Property(m => m.Text).HasMaxLength(4000);
            e.Property(m => m.UndoJson).HasColumnType("jsonb");
            e.HasIndex(m => new { m.HomeId, m.Id });
        });
    }
}
