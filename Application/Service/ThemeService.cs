using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Mappers;
using Domain.Interfaces;
using Microsoft.Extensions.Caching.Memory;

namespace Application.Services;

public class ThemeService(IThemeRepository themeRepository, IMemoryCache cache) : IThemeService
{
    public async Task<ApiResponse<List<GetThemeDto>>> GetThemesAsync()
    {
        if (!cache.TryGetValue("themes", out List<GetThemeDto>? items))
        {
            items = (await themeRepository.GetThemesAsync()).Select(x => x.ToDto()).ToList();
            cache.Set("themes", items, TimeSpan.FromMinutes(30));
        }

        return ApiResponse<List<GetThemeDto>>.Ok(items!);
    }
}
