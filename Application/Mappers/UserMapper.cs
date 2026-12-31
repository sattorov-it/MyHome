using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class UserMapper
{
    public static GetUserDto ToDto(this User model) => new()
    {
        Id = model.Id,
        FullName = model.FullName,
        Email = model.Email,
        Role = model.Role,
        IsBlocked = model.IsBlocked
    };
}
