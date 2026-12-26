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
    /// <summary>modern, classic, national ё scandi</summary>
    [HttpPost("theme/{code}")]
    public async Task<ApiResponse<GetVariantDto>> ApplyTheme(int id, string code)
    {
        return await service.ApplyThemeAsync(id, code);
    }

    /// <summary>Мебелро худкор меҷойгирад</summary>
    [HttpPost("furnish")]
    public async Task<ApiResponse<GetVariantDto>> Furnish(int id)
    {
        return await service.FurnishAsync(id);
    }

    /// <summary>Агар X ва Y набошанд, барнома худаш ҷой меёбад</summary>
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

    /// <summary>Нархи тахминӣ ва марҳилаҳои сохтмон</summary>
    [HttpGet("cost")]
    public async Task<ApiResponse<GetCostDto>> GetCost(int id)
    {
        return await service.GetCostAsync(id);
    }
}
