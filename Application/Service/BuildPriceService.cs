using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Domain.Interfaces;
using Domain.Models;

namespace Application.Services;

public class BuildPriceService(IBuildPriceRepository repository) : IBuildPriceService
{
    public async Task<ApiResponse<List<BuildPriceDto>>> GetAsync()
    {
        var saved = await repository.GetAllAsync();
        return ApiResponse<List<BuildPriceDto>>.Ok(BuildPrice.Defaults
            .Select(d => new BuildPriceDto { Level = d.Key, Price = saved.FirstOrDefault(x => x.Level == d.Key)?.Price ?? d.Value })
            .ToList());
    }

    public async Task<ApiResponse<bool>> SetAsync(BuildPriceDto dto)
    {
        var saved = (await repository.GetAllAsync()).FirstOrDefault(x => x.Level == dto.Level);
        if (saved is null) await repository.AddAsync(new BuildPrice { Level = dto.Level, Price = dto.Price });
        else
        {
            saved.Price = dto.Price;
            await repository.SaveChangesAsync();
        }
        return ApiResponse<bool>.Ok(true);
    }
}
