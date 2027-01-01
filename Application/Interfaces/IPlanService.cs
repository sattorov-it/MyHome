using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IPlanService
{
    Task<ApiResponse<List<GetVariantDto>>> GenerateAsync(int homeId);
    Task<ApiResponse<List<GetVariantDto>>> SetUpperAsync(int homeId, UpperFloorDto dto);
    Task<ApiResponse<List<GetVariantDto>>> GetPlansAsync(int homeId);
    Task<ApiResponse<GetVariantDto>> GetPlanAsync(int id);
    Task<ApiResponse<bool>> ChooseAsync(int id);
    Task<ApiResponse<bool>> RenameSpaceAsync(int id, int spaceId, RenameSpaceDto dto);
    Task<ApiResponse<GetVariantDto>> MoveOpeningAsync(int id, MoveOpeningDto dto);
    Task<ApiResponse<GetVariantDto>> MoveWallAsync(int id, MoveWallDto dto);
    Task<ApiResponse<GetVariantDto>> ResizeRoomAsync(int id, ResizeRoomDto dto);
    Task<ApiResponse<GetVariantDto>> UndoAsync(int id);
    Task<ApiResponse<GetVariantDto>> PlaceOutdoorAsync(int id, PlaceOutdoorDto dto);
}
