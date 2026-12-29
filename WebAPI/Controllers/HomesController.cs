using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Domain.Filters;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/homes")]
public class HomesController(IHomeService service) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResponse<List<GetHomeDto>>> GetHomes([FromQuery] HomeFilter filter)
    {
        return await service.GetHomesAsync(filter);
    }

    [HttpGet("{id:int}")]
    public async Task<ApiResponse<GetHomeDto>> GetHome(int id)
    {
        return await service.GetHomeAsync(id);
    }

    [HttpPost]
    public async Task<ApiResponse<GetHomeDto>> AddHome(CreateHomeDto dto)
    {
        return await service.AddHomeAsync(dto);
    }

    [HttpPut("{id:int}")]
    public async Task<ApiResponse<GetHomeDto>> UpdateHome(int id, UpdateHomeDto dto)
    {
        return await service.UpdateHomeAsync(id, dto);
    }

    /// <summary>Крыша, цвет стен и забор. Планы не меняются</summary>
    [HttpPut("{id:int}/exterior")]
    public async Task<ApiResponse<GetHomeDto>> SetExterior(int id, ExteriorDto dto)
    {
        return await service.SetExteriorAsync(id, dto);
    }

    [HttpDelete("{id:int}")]
    public async Task<ApiResponse<bool>> DeleteHome(int id)
    {
        return await service.DeleteHomeAsync(id);
    }
}
