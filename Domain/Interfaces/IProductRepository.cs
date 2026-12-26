using Domain.Filters;
using Domain.Models;

namespace Domain.Interfaces;

public interface IProductRepository
{
    Task<(List<Product> Items, int TotalRecords)> GetProductsAsync(ProductFilter filter);
    Task<List<Product>> GetAllAsync();
    Task<Product?> GetProductAsync(int id);
    Task<bool> IsUsedAsync(int id);
    Task AddProductAsync(Product product);
    Task DeleteProductAsync(Product product);
    Task SaveChangesAsync();
}
