using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/catalog/themes")]
public class ThemesController(IThemeService service) : ControllerBase
{
    [HttpGet]
    public async Task<ApiResponse<List<GetThemeDto>>> GetThemes()
    {
        return await service.GetThemesAsync();
    }
}
