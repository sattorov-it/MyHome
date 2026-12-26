using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class VariantRepository(ApplicationDbContext context) : IVariantRepository
{
    public async Task<Variant?> GetVariantAsync(int id, Guid ownerId) =>
        await Full(context.Variants).Include(v => v.Home).FirstOrDefaultAsync(v => v.Id == id && v.Home.OwnerId == ownerId);

    public async Task<List<Variant>> GetByHomeAsync(int homeId) =>
        await Full(context.Variants).AsNoTracking().Where(v => v.HomeId == homeId).OrderBy(v => v.Number).ToListAsync();

    public async Task<List<Variant>> GetWithVotesAsync(int homeId) =>
        await context.Variants.AsNoTracking().Include(v => v.Votes).Where(v => v.HomeId == homeId).ToListAsync();

    public async Task<bool> IsSharedAsync(int variantId, string shareCode) =>
        await context.Variants.AnyAsync(v => v.Id == variantId && v.Home.ShareCode == shareCode);

    public async Task SaveChangesAsync() => await context.SaveChangesAsync();

    private static IQueryable<Variant> Full(IQueryable<Variant> query) => query
        .Include(v => v.Theme).Include(v => v.Openings).Include(v => v.Outdoor)
        .Include(v => v.Spaces).ThenInclude(s => s.Floor)
        .Include(v => v.Spaces).ThenInclude(s => s.Wall)
        .Include(v => v.Spaces).ThenInclude(s => s.Products).ThenInclude(p => p.Product);
}
