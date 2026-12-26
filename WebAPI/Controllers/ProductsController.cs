using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Domain.Filters;
using Domain.Models;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/catalog/products")]
public class ProductsController(IProductService service) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResponse<List<GetProductDto>>> GetProducts([FromQuery] ProductFilter filter)
    {
        return await service.GetProductsAsync(filter);
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPost]
    public async Task<ApiResponse<int>> AddProduct(CreateProductDto dto)
    {
        return await service.AddProductAsync(dto);
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPut("{id:int}")]
    public async Task<ApiResponse<int>> UpdateProduct(int id, UpdateProductDto dto)
    {
        return await service.UpdateProductAsync(id, dto);
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpDelete("{id:int}")]
    public async Task<ApiResponse<bool>> DeleteProduct(int id)
    {
        return await service.DeleteProductAsync(id);
    }
}
