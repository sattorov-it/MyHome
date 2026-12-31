using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Domain.Filters;
using Domain.Models;

namespace WebAPI.Controllers;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/v1/users")]
public class UsersController(IUserService service) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResponse<List<GetUserDto>>> GetUsers([FromQuery] UserFilter filter)
    {
        return await service.GetUsersAsync(filter);
    }

    [HttpPut("{id:guid}/role")]
    public async Task<ApiResponse<bool>> AssignRole(Guid id, AssignRoleDto dto)
    {
        return await service.AssignRoleAsync(id, dto);
    }

    [HttpDelete("{id:guid}")]
    public async Task<ApiResponse<bool>> DeleteUser(Guid id)
    {
        return await service.DeleteUserAsync(id);
    }

    [HttpPut("{id:guid}/password")]
    public async Task<ApiResponse<bool>> SetPassword(Guid id, SetPasswordDto dto)
    {
        return await service.SetPasswordAsync(id, dto);
    }

    [HttpPut("{id:guid}/block")]
    public async Task<ApiResponse<bool>> SetBlocked(Guid id, BlockUserDto dto)
    {
        return await service.SetBlockedAsync(id, dto);
    }

    [HttpGet("stats")]
    public async Task<ApiResponse<GetStatsDto>> GetStats()
    {
        return await service.GetStatsAsync();
    }
}
