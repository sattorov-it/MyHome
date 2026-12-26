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
}
