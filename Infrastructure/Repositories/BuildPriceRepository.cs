using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class BuildPriceRepository(ApplicationDbContext context) : IBuildPriceRepository
{
    public async Task<List<BuildPrice>> GetAllAsync() => await context.BuildPrices.ToListAsync();

    public async Task AddAsync(BuildPrice price)
    {
        context.BuildPrices.Add(price);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync() => await context.SaveChangesAsync();
}
