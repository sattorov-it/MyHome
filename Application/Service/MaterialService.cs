using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Mappers;
using Application.Exceptions;
using Domain.Models;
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

    public async Task<ApiResponse<int>> AddMaterialAsync(CreateMaterialDto dto)
    {
        await CheckNameAsync(dto.Name, 0);
        var material = new Material { Name = dto.Name.Trim(), Color = dto.Color };
        Fill(material, dto);
        await materialRepository.AddMaterialAsync(material);
        cache.Remove("materials");
        return ApiResponse<int>.Ok(material.Id);
    }

    public async Task<ApiResponse<int>> UpdateMaterialAsync(int id, UpdateMaterialDto dto)
    {
        var material = await materialRepository.FindAsync(id);
        if (material is null) return ApiResponse<int>.NotFound("Материал");
        await CheckNameAsync(dto.Name, id);
        if (material.Surface != dto.Surface && await materialRepository.IsUsedAsync(id))
            throw AppException.Conflict("Материал используется в проектах, его тип менять нельзя");

        Fill(material, dto);
        await materialRepository.SaveChangesAsync();
        cache.Remove("materials");
        return ApiResponse<int>.Ok(material.Id);
    }

    public async Task<ApiResponse<bool>> DeleteMaterialAsync(int id)
    {
        var material = await materialRepository.FindAsync(id);
        if (material is null) return ApiResponse<bool>.NotFound("Материал");
        if (await materialRepository.IsUsedAsync(id)) throw AppException.Conflict("Этот материал используется в проектах");

        await materialRepository.DeleteMaterialAsync(material);
        cache.Remove("materials");
        return ApiResponse<bool>.Ok(true);
    }

    private async Task CheckNameAsync(string name, int id)
    {
        var all = await materialRepository.GetMaterialsAsync();
        if (all.Any(m => m.Id != id && m.Name.Equals(name.Trim(), StringComparison.OrdinalIgnoreCase)))
            throw AppException.Conflict("Материал с таким названием уже есть");
    }

    private static void Fill(Material material, CreateMaterialDto dto)
    {
        material.Surface = dto.Surface;
        material.Name = dto.Name.Trim();
        material.Level = dto.Level;
        material.Color = dto.Color;
        material.PricePerM2 = dto.PricePerM2;
    }
}
