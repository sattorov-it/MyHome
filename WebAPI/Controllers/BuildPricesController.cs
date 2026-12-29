using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Domain.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WebAPI.Controllers;

/// <summary>Цена стройки за 1 м²</summary>
[ApiController]
[Authorize]
[Route("api/v1/catalog/build-prices")]
public class BuildPricesController(IBuildPriceService service) : ControllerBase
{
    [HttpGet]
    public async Task<ApiResponse<List<BuildPriceDto>>> GetBuildPrices()
    {
        return await service.GetAsync();
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPut]
    public async Task<ApiResponse<bool>> SetBuildPrice(BuildPriceDto dto)
    {
        return await service.SetAsync(dto);
    }
}
