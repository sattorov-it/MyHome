using Domain.Models;

namespace Domain.Interfaces;

public interface IBuildPriceRepository
{
    Task<List<BuildPrice>> GetAllAsync();
    Task AddAsync(BuildPrice price);
    Task SaveChangesAsync();
}
