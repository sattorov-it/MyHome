using Domain.Filters;
using Domain.Models;

namespace Domain.Interfaces;

public interface IHomeRepository
{
    Task<(List<Home> Items, int TotalRecords)> GetHomesAsync(Guid ownerId, HomeFilter filter);
    Task<Home?> GetHomeAsync(int id, Guid ownerId);
    Task<Home?> GetByShareCodeAsync(string code);
    Task AddHomeAsync(Home home);
    Task DeleteHomeAsync(Home home);
    Task SaveChangesAsync();
}
