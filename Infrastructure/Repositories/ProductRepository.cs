using Domain.Filters;
using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class ProductRepository(ApplicationDbContext context) : IProductRepository
{
    public async Task<(List<Product> Items, int TotalRecords)> GetProductsAsync(ProductFilter filter)
    {
        var products = context.Products.AsNoTracking();
        if (filter.Kind is { } kind) products = products.Where(p => p.Kind == kind);
        if (filter.Level is { } level) products = products.Where(p => p.Level == level);
        if (filter.MaxPrice is { } maxPrice) products = products.Where(p => p.Price <= maxPrice);

        var totalRecords = await products.CountAsync();
        var items = await products.OrderBy(p => p.Kind).ThenBy(p => p.Price).ThenBy(p => p.Id)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();
        return (items, totalRecords);
    }

    public async Task<List<Product>> GetAllAsync() => await context.Products.ToListAsync();

    public async Task<Product?> GetProductAsync(int id) => await context.Products.FirstOrDefaultAsync(p => p.Id == id);

    public async Task<bool> IsUsedAsync(int id) => await context.PlacedProducts.AnyAsync(p => p.ProductId == id);

    public async Task AddProductAsync(Product product)
    {
        context.Products.Add(product);
        await context.SaveChangesAsync();
    }

    public async Task DeleteProductAsync(Product product)
    {
        context.Products.Remove(product);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync() => await context.SaveChangesAsync();
}
