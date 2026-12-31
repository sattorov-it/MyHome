using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IMaterialService
{
    Task<ApiResponse<List<GetMaterialDto>>> GetMaterialsAsync();
    Task<ApiResponse<int>> AddMaterialAsync(CreateMaterialDto dto);
    Task<ApiResponse<int>> UpdateMaterialAsync(int id, UpdateMaterialDto dto);
    Task<ApiResponse<bool>> DeleteMaterialAsync(int id);
}
