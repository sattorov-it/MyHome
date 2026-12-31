using Domain.Filters;
using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class HomeRepository(ApplicationDbContext context) : IHomeRepository
{
    public async Task<(List<Home> Items, int TotalRecords)> GetHomesAsync(Guid ownerId, HomeFilter filter)
    {
        var homes = context.Homes.AsNoTracking().Where(h => h.OwnerId == ownerId);
        if (filter.Kind is { } kind) homes = homes.Where(h => h.Kind == kind);
        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().ToLower();
            homes = homes.Where(h => h.Name.ToLower().Contains(search));
        }

        var totalRecords = await homes.CountAsync();
        var sorted = filter.Sort switch
        {
            "old" => homes.OrderBy(h => h.Id),
            "area" => homes.OrderByDescending(h => h.AreaM2).ThenByDescending(h => h.Id),
            _ => homes.OrderByDescending(h => h.Id)
        };
        var items = await sorted.Include(h => h.Rooms).Include(h => h.Variants)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();
        return (items, totalRecords);
    }

    public async Task<Home?> GetHomeAsync(int id, Guid ownerId) =>
        await context.Homes.Include(h => h.Rooms).Include(h => h.Variants).FirstOrDefaultAsync(h => h.Id == id && h.OwnerId == ownerId);

    public async Task AddHomeAsync(Home home)
    {
        context.Homes.Add(home);
        await context.SaveChangesAsync();
    }

    public async Task DeleteHomeAsync(Home home)
    {
        context.Homes.Remove(home);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync() => await context.SaveChangesAsync();
}
