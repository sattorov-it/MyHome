using Domain.Models;

namespace Domain.Interfaces;

public interface IMaterialRepository
{
    Task<List<Material>> GetMaterialsAsync();
    Task<List<Material>> GetAllAsync();
    Task<List<Material>> GetByLevelAsync(BudgetLevel level);
    Task<Material?> GetMaterialAsync(int id, SurfaceKind surface);
}
