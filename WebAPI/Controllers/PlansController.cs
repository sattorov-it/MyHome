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

    /// <summary>Строит, меняет или убирает 2 этаж. 1 этаж и его мебель не трогаются</summary>
    [HttpPut("homes/{homeId:int}/upper-floor")]
    public async Task<ApiResponse<List<GetVariantDto>>> SetUpper(int homeId, UpperFloorDto dto)
    {
        return await service.SetUpperAsync(homeId, dto);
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

    /// <summary>Переносит окно или дверь</summary>
    [HttpPost("plans/{id:int}/move-opening")]
    public async Task<ApiResponse<GetVariantDto>> MoveOpening(int id, MoveOpeningDto dto)
    {
        return await service.MoveOpeningAsync(id, dto);
    }

    /// <summary>Переносит стену между двумя комнатами</summary>
    [HttpPost("plans/{id:int}/move-wall")]
    public async Task<ApiResponse<GetVariantDto>> MoveWall(int id, MoveWallDto dto)
    {
        return await service.MoveWallAsync(id, dto);
    }

    /// <summary>Задаёт площадь комнаты в квадратных метрах</summary>
    [HttpPost("plans/{id:int}/resize-room")]
    public async Task<ApiResponse<GetVariantDto>> ResizeRoom(int id, ResizeRoomDto dto)
    {
        return await service.ResizeRoomAsync(id, dto);
    }

    /// <summary>Переносит гараж или бассейн: слева, справа или сзади</summary>
    [HttpPost("plans/{id:int}/place-outdoor")]
    public async Task<ApiResponse<GetVariantDto>> PlaceOutdoor(int id, PlaceOutdoorDto dto)
    {
        return await service.PlaceOutdoorAsync(id, dto);
    }

    [HttpPut("plans/{id:int}/spaces/{spaceId:int}/name")]
    public async Task<ApiResponse<bool>> RenameSpace(int id, int spaceId, RenameSpaceDto dto)
    {
        return await service.RenameSpaceAsync(id, spaceId, dto);
    }

    [HttpPost("plans/{id:int}/undo")]
    public async Task<ApiResponse<GetVariantDto>> Undo(int id)
    {
        return await service.UndoAsync(id);
    }
}
