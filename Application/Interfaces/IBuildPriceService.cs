using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IBuildPriceService
{
    Task<ApiResponse<List<BuildPriceDto>>> GetAsync();
    Task<ApiResponse<bool>> SetAsync(BuildPriceDto dto);
}
