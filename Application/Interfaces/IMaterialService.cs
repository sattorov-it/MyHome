using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IMaterialService
{
    Task<ApiResponse<List<GetMaterialDto>>> GetMaterialsAsync();
}
