using Application.DTOs;
using Application.Responses;
using Domain.Filters;

namespace Application.Interfaces;

public interface IProductService
{
    Task<PagedResponse<List<GetProductDto>>> GetProductsAsync(ProductFilter filter);
    Task<ApiResponse<int>> AddProductAsync(CreateProductDto dto);
    Task<ApiResponse<int>> UpdateProductAsync(int id, UpdateProductDto dto);
    Task<ApiResponse<bool>> DeleteProductAsync(int id);
}
