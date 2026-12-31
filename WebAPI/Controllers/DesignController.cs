using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/plans/{id:int}")]
public class DesignController(IDesignService service) : ControllerBase
{
    /// <summary>modern, classic, national или scandi</summary>
    [HttpPost("theme/{code}")]
    public async Task<ApiResponse<GetVariantDto>> ApplyTheme(int id, string code)
    {
        return await service.ApplyThemeAsync(id, code);
    }

    /// <summary>Расставляет мебель автоматически</summary>
    [HttpPost("furnish")]
    public async Task<ApiResponse<GetVariantDto>> Furnish(int id)
    {
        return await service.FurnishAsync(id);
    }

    /// <summary>Если X и Y не заданы, программа сама найдёт место</summary>
    [HttpPost("furniture")]
    public async Task<ApiResponse<int>> AddProduct(int id, CreatePlacedProductDto dto)
    {
        return await service.AddProductAsync(id, dto);
    }

    [HttpPut("furniture/{placedId:int}")]
    public async Task<ApiResponse<bool>> MoveProduct(int id, int placedId, UpdatePlacedProductDto dto)
    {
        return await service.MoveProductAsync(id, placedId, dto);
    }

    /// <summary>Убирает всю мебель дома</summary>
    [HttpDelete("furniture")]
    public async Task<ApiResponse<bool>> Clear(int id)
    {
        return await service.ClearAsync(id);
    }

    [HttpDelete("furniture/{placedId:int}")]
    public async Task<ApiResponse<bool>> RemoveProduct(int id, int placedId)
    {
        return await service.RemoveProductAsync(id, placedId);
    }

    [HttpPut("spaces/{spaceId:int}/finish")]
    public async Task<ApiResponse<bool>> FinishSpace(int id, int spaceId, FinishSpaceDto dto)
    {
        return await service.FinishSpaceAsync(id, spaceId, dto);
    }

    /// <summary>Примерная цена и этапы строительства</summary>
    [HttpGet("cost")]
    public async Task<ApiResponse<GetCostDto>> GetCost(int id)
    {
        return await service.GetCostAsync(id);
    }
}
