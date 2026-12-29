using Application.DTOs;
using Application.Responses;
using Domain.Filters;
using Domain.Language;
using Domain.Planning;

namespace Application.Interfaces;

public interface IHomeService
{
    Task<PagedResponse<List<GetHomeDto>>> GetHomesAsync(HomeFilter filter);
    Task<ApiResponse<GetHomeDto>> GetHomeAsync(int id);
    Task<ApiResponse<GetHomeDto>> AddHomeAsync(CreateHomeDto dto);
    Task<ApiResponse<GetHomeDto>> UpdateHomeAsync(int id, UpdateHomeDto dto);
    Task<ApiResponse<bool>> DeleteHomeAsync(int id);
    Task<ApiResponse<GetHomeDto>> SetExteriorAsync(int id, ExteriorDto dto);
    ApiResponse<ParsedWish> Understand(TextDto dto);
    ApiResponse<Advice> Advise(FamilyDto dto);
}
