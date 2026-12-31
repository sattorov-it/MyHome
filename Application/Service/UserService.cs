using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Filters;
using Domain.Interfaces;
using Domain.Models;

namespace Application.Services;

public class UserService(IUserRepository userRepository, ICurrentUserService currentUser) : IUserService
{
    public async Task<PagedResponse<List<GetUserDto>>> GetUsersAsync(UserFilter filter)
    {
        var (users, totalRecords) = await userRepository.GetUsersAsync(filter);
        return new PagedResponse<List<GetUserDto>>(users.Select(u => u.ToDto()).ToList(), filter.Page, filter.PageSize, totalRecords);
    }

    public async Task<ApiResponse<bool>> AssignRoleAsync(Guid id, AssignRoleDto dto)
    {
        if (!Roles.All.Contains(dto.Role)) throw AppException.Bad("Такой роли нет: " + dto.Role);
        if (id == currentUser.UserId) throw AppException.Bad("Нельзя изменить свою роль");
        if (await userRepository.GetByIdAsync(id) is null) return ApiResponse<bool>.NotFound("Пользователь");

        await userRepository.SetRoleAsync(id, dto.Role);
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> DeleteUserAsync(Guid id)
    {
        if (id == currentUser.UserId) throw AppException.Bad("Нельзя удалить себя");
        if (await userRepository.GetByIdAsync(id) is null) return ApiResponse<bool>.NotFound("Пользователь");

        await userRepository.DeleteAsync(id);
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> SetPasswordAsync(Guid id, SetPasswordDto dto)
    {
        if (id == currentUser.UserId) throw AppException.Bad("Свой пароль меняйте в профиле");
        if (await userRepository.GetByIdAsync(id) is null) return ApiResponse<bool>.NotFound("Пользователь");

        await userRepository.SetPasswordAsync(id, dto.Password);
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> SetBlockedAsync(Guid id, BlockUserDto dto)
    {
        if (id == currentUser.UserId) throw AppException.Bad("Нельзя заблокировать себя");
        if (await userRepository.GetByIdAsync(id) is null) return ApiResponse<bool>.NotFound("Пользователь");

        await userRepository.SetBlockedAsync(id, dto.Blocked);
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<GetStatsDto>> GetStatsAsync()
    {
        var (users, homes, blocked) = await userRepository.GetStatsAsync();
        return ApiResponse<GetStatsDto>.Ok(new GetStatsDto { Users = users, Homes = homes, Blocked = blocked });
    }
}
