using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1")]
public class PlansController(IPlanService service) : ControllerBase
{
    /// <summary>Создаёт до 3 разных вариантов плана</summary>
    [HttpPost("homes/{homeId:int}/plans")]
    public async Task<ApiResponse<List<GetVariantDto>>> Generate(int homeId)
    {
        return await service.GenerateAsync(homeId);
    }

    [HttpGet("homes/{homeId:int}/plans")]
    public async Task<ApiResponse<List<GetVariantDto>>> GetPlans(int homeId)
    {
        return await service.GetPlansAsync(homeId);
    }

    [HttpGet("plans/{id:int}")]
    public async Task<ApiResponse<GetVariantDto>> GetPlan(int id)
    {
        return await service.GetPlanAsync(id);
    }

    [HttpPost("plans/{id:int}/choose")]
    public async Task<ApiResponse<bool>> Choose(int id)
    {
        return await service.ChooseAsync(id);
    }

    /// <summary>Переносит стену между двумя комнатами</summary>
    [HttpPost("plans/{id:int}/move-wall")]
    public async Task<ApiResponse<GetVariantDto>> MoveWall(int id, MoveWallDto dto)
    {
        return await service.MoveWallAsync(id, dto);
    }

    [HttpPut("plans/{id:int}/spaces/{spaceId:int}/name")]
    public async Task<ApiResponse<bool>> RenameSpace(int id, int spaceId, RenameSpaceDto dto)
    {
        return await service.RenameSpaceAsync(id, spaceId, dto);
    }
}
