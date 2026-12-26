using Application.DTOs;
using Application.Responses;
using Domain.Filters;

namespace Application.Interfaces;

public interface IUserService
{
    Task<PagedResponse<List<GetUserDto>>> GetUsersAsync(UserFilter filter);
    Task<ApiResponse<bool>> AssignRoleAsync(Guid id, AssignRoleDto dto);
}
