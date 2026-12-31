using Application.DTOs;
using Application.Responses;
using Domain.Filters;

namespace Application.Interfaces;

public interface IUserService
{
    Task<PagedResponse<List<GetUserDto>>> GetUsersAsync(UserFilter filter);
    Task<ApiResponse<bool>> AssignRoleAsync(Guid id, AssignRoleDto dto);
    Task<ApiResponse<bool>> DeleteUserAsync(Guid id);
    Task<ApiResponse<bool>> SetPasswordAsync(Guid id, SetPasswordDto dto);
    Task<ApiResponse<bool>> SetBlockedAsync(Guid id, BlockUserDto dto);
    Task<ApiResponse<GetStatsDto>> GetStatsAsync();
}
