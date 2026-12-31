using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Domain.Models;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/catalog/materials")]
public class MaterialsController(IMaterialService service) : ControllerBase
{
    [HttpGet]
    public async Task<ApiResponse<List<GetMaterialDto>>> GetMaterials()
    {
        return await service.GetMaterialsAsync();
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPost]
    public async Task<ApiResponse<int>> AddMaterial(CreateMaterialDto dto)
    {
        return await service.AddMaterialAsync(dto);
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPut("{id:int}")]
    public async Task<ApiResponse<int>> UpdateMaterial(int id, UpdateMaterialDto dto)
    {
        return await service.UpdateMaterialAsync(id, dto);
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpDelete("{id:int}")]
    public async Task<ApiResponse<bool>> DeleteMaterial(int id)
    {
        return await service.DeleteMaterialAsync(id);
    }
}
