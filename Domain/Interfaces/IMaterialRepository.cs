using Domain.Models;

namespace Domain.Interfaces;

public interface IMaterialRepository
{
    Task<List<Material>> GetMaterialsAsync();
    Task<List<Material>> GetAllAsync();
    Task<List<Material>> GetByLevelAsync(BudgetLevel level);
    Task<Material?> GetMaterialAsync(int id, SurfaceKind surface);
    Task<Material?> FindAsync(int id);
    Task<bool> IsUsedAsync(int id);
    Task AddMaterialAsync(Material material);
    Task DeleteMaterialAsync(Material material);
    Task SaveChangesAsync();
}
