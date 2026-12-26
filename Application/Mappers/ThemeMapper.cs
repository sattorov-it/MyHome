using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class ThemeMapper
{
    public static GetThemeDto ToDto(this Theme model) => new()
    {
        Code = model.Code,
        Name = model.Name,
        WallColor = model.WallColor,
        AccentColor = model.AccentColor,
        WoodColor = model.WoodColor
    };
}
