using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Filters;
using Domain.Interfaces;
using Domain.Models;

namespace Application.Services;

public class ProductService(IProductRepository productRepository) : IProductService
{
    public async Task<PagedResponse<List<GetProductDto>>> GetProductsAsync(ProductFilter filter)
    {
        var (products, totalRecords) = await productRepository.GetProductsAsync(filter);
        return new PagedResponse<List<GetProductDto>>(products.Select(p => p.ToDto()).ToList(), filter.Page, filter.PageSize, totalRecords);
    }

    public async Task<ApiResponse<int>> AddProductAsync(CreateProductDto dto)
    {
        var product = new Product { Name = dto.Name.Trim(), Color = dto.Color };
        Fill(product, dto);
        await productRepository.AddProductAsync(product);
        return ApiResponse<int>.Ok(product.Id);
    }

    public async Task<ApiResponse<int>> UpdateProductAsync(int id, UpdateProductDto dto)
    {
        var product = await productRepository.GetProductAsync(id);
        if (product is null) return ApiResponse<int>.NotFound("Мебель");

        // иначе стоящая мебель может перестать помещаться в комнатах
        if ((product.Kind, product.Width, product.Depth) != (dto.Kind, dto.Width, dto.Depth) && await productRepository.IsUsedAsync(id))
            throw AppException.Conflict("Эта мебель стоит в проектах: вид и размер менять нельзя");
        Fill(product, dto);
        await productRepository.SaveChangesAsync();
        return ApiResponse<int>.Ok(product.Id);
    }

    public async Task<ApiResponse<bool>> DeleteProductAsync(int id)
    {
        var product = await productRepository.GetProductAsync(id);
        if (product is null) return ApiResponse<bool>.NotFound("Мебель");
        if (await productRepository.IsUsedAsync(id)) throw AppException.Conflict("Эта мебель используется в проектах");

        await productRepository.DeleteProductAsync(product);
        return ApiResponse<bool>.Ok(true);
    }

    private static void Fill(Product product, CreateProductDto dto)
    {
        product.Kind = dto.Kind;
        product.Name = dto.Name.Trim();
        product.Level = dto.Level;
        product.Width = dto.Width;
        product.Depth = dto.Depth;
        product.Height = dto.Height;
        product.Color = dto.Color;
        product.Price = dto.Price;
    }
}
