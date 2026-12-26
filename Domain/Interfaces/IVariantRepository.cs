using Domain.Models;

namespace Domain.Interfaces;

public interface IVariantRepository
{
    Task<Variant?> GetVariantAsync(int id, Guid ownerId);
    Task<List<Variant>> GetByHomeAsync(int homeId);
    Task<List<Variant>> GetWithVotesAsync(int homeId);
    Task<bool> IsSharedAsync(int variantId, string shareCode);
    Task SaveChangesAsync();
}
