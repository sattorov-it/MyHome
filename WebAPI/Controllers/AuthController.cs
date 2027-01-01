using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/auth")]
public class AuthController(IAuthService service) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("register")]
    [EnableRateLimiting("auth")]
    public async Task<ApiResponse<LoginResponse>> Register(RegisterDto dto)
    {
        return await service.RegisterAsync(dto);
    }

    [AllowAnonymous]
    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<ApiResponse<LoginResponse>> Login(LoginDto dto)
    {
        return await service.LoginAsync(dto);
    }

    [HttpGet("me")]
    public async Task<ApiResponse<GetUserDto>> Me()
    {
        return await service.MeAsync();
    }

    [HttpPost("change-password")]
    public async Task<ApiResponse<LoginResponse>> ChangePassword(ChangePasswordDto dto)
    {
        return await service.ChangePasswordAsync(dto);
    }
}
