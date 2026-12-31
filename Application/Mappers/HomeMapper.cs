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
        Rooms = model.Rooms.Where(r => r.Floor == 1).ToDictionary(r => r.Kind, r => r.Count),
        UpperRooms = model.Rooms.Where(r => r.Floor == 2).ToDictionary(r => r.Kind, r => r.Count),
        VariantCount = model.Variants.Count(v => v.Floor == 1),
        ChosenVariantId = model.ChosenVariantId,
        RoofShape = model.RoofShape,
        RoofColor = model.RoofColor,
        HouseColor = model.HouseColor,
        FenceKind = model.FenceKind,
        FenceColor = model.FenceColor,
        TerraceKind = model.TerraceKind,
        CreatedAt = model.CreatedAt
    };
}
