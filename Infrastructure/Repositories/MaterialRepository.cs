using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class MaterialRepository(ApplicationDbContext context) : IMaterialRepository
{
    public async Task<List<Material>> GetMaterialsAsync() =>
        await context.Materials.AsNoTracking().OrderBy(m => m.Surface).ThenBy(m => m.PricePerM2).ToListAsync();

    public async Task<List<Material>> GetAllAsync() => await context.Materials.ToListAsync();

    public async Task<List<Material>> GetByLevelAsync(BudgetLevel level) =>
        await context.Materials.Where(m => m.Level == level).ToListAsync();

    public async Task<Material?> GetMaterialAsync(int id, SurfaceKind surface) =>
        await context.Materials.FirstOrDefaultAsync(m => m.Id == id && m.Surface == surface);
}
