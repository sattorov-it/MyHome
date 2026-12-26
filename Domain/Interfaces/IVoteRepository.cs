using Domain.Models;

namespace Domain.Interfaces;

public interface IVoteRepository
{
    Task<Vote?> GetVoteAsync(int variantId, string voterName);
    Task AddVoteAsync(Vote vote);
    Task SaveChangesAsync();
}
