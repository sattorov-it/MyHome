using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class ThemeRepository(ApplicationDbContext context) : IThemeRepository
{
    public async Task<List<Theme>> GetThemesAsync() => await context.Themes.AsNoTracking().OrderBy(t => t.Id).ToListAsync();

    public async Task<Theme?> GetThemeAsync(int id) => await context.Themes.FirstOrDefaultAsync(t => t.Id == id);

    public async Task<Theme?> GetByCodeAsync(string code) => await context.Themes.FirstOrDefaultAsync(t => t.Code == code);
}
