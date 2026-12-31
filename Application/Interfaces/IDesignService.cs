using Application.DTOs;
using Application.Responses;
using Domain.Models;

namespace Application.Interfaces;

public interface IDesignService
{
    Task<ApiResponse<GetVariantDto>> ApplyThemeAsync(int variantId, string code);
    Task<Variant?> UpperOfAsync(Variant v);
    Task SetThemeAsync(Variant variant, string code);
    Task<ApiResponse<GetVariantDto>> FurnishAsync(int variantId);
    Task<ApiResponse<int>> AddProductAsync(int variantId, CreatePlacedProductDto dto);
    Task<ApiResponse<bool>> MoveProductAsync(int variantId, int placedId, UpdatePlacedProductDto dto);
    Task<ApiResponse<bool>> ClearAsync(int variantId);
    Task<ApiResponse<bool>> RemoveProductAsync(int variantId, int placedId);
    Task<ApiResponse<bool>> FinishSpaceAsync(int variantId, int spaceId, FinishSpaceDto dto);
    Task<ApiResponse<GetCostDto>> GetCostAsync(int variantId);
    Task<GetCostDto> CostAsync(Variant variant);
}
