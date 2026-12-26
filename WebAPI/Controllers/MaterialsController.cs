using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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
}
