using Domain.Models;

namespace Domain.Interfaces;

public interface IVariantRepository
{
    Task<Variant?> GetVariantAsync(int id, Guid ownerId);
    Task<List<Variant>> GetByHomeAsync(int homeId);
    Task SaveChangesAsync();
}
