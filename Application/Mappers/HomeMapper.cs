using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class HomeMapper
{
    public static GetHomeDto ToDto(this Home model) => new()
    {
        Id = model.Id,
        Name = model.Name,
        Kind = model.Kind,
        AreaM2 = model.AreaM2,
        Sotikh = model.AreaM2 / 100,
        PlotRatio = model.PlotRatio,
        Facade = model.Facade,
        Budget = model.Budget,
        Pool = model.Pool,
        Garage = model.Garage,
        Terrace = model.Terrace,
        Rooms = model.Rooms.ToDictionary(r => r.Kind, r => r.Count),
        VariantCount = model.Variants.Count,
        ChosenVariantId = model.ChosenVariantId,
        ShareCode = model.ShareCode,
        CreatedAt = model.CreatedAt
    };
}
