using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Mappers;
using Domain.Interfaces;
using Microsoft.Extensions.Caching.Memory;

namespace Application.Services;

public class MaterialService(IMaterialRepository materialRepository, IMemoryCache cache) : IMaterialService
{
    public async Task<ApiResponse<List<GetMaterialDto>>> GetMaterialsAsync()
    {
        if (!cache.TryGetValue("materials", out List<GetMaterialDto>? items))
        {
            items = (await materialRepository.GetMaterialsAsync()).Select(x => x.ToDto()).ToList();
            cache.Set("materials", items, TimeSpan.FromMinutes(30));
        }

        return ApiResponse<List<GetMaterialDto>>.Ok(items!);
    }
}
