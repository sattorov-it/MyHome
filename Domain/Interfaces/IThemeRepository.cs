using Domain.Models;

namespace Domain.Interfaces;

public interface IThemeRepository
{
    Task<List<Theme>> GetThemesAsync();
    Task<Theme?> GetThemeAsync(int id);
    Task<Theme?> GetByCodeAsync(string code);
}
