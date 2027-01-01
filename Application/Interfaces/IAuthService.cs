using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IAuthService
{
    Task<ApiResponse<LoginResponse>> RegisterAsync(RegisterDto dto);
    Task<ApiResponse<LoginResponse>> LoginAsync(LoginDto dto);
    Task<ApiResponse<GetUserDto>> MeAsync();
    Task<ApiResponse<LoginResponse>> ChangePasswordAsync(ChangePasswordDto dto);
}
