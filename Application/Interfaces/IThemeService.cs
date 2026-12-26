using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IThemeService
{
    Task<ApiResponse<List<GetThemeDto>>> GetThemesAsync();
}
