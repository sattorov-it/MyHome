using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class VariantMapper
{
    public static GetVariantDto ToDto(this Variant model) => new()
    {
        Id = model.Id,
        Number = model.Number,
        Floor = model.Floor,
        Width = model.Width,
        Depth = model.Depth,
        HouseArea = Math.Round(model.Width * model.Depth, 1),
        PlotWidth = model.PlotWidth,
        PlotDepth = model.PlotDepth,
        HouseX = model.HouseX,
        HouseY = model.HouseY,
        GardenArea = Math.Round(model.PlotWidth * model.PlotDepth - model.Width * model.Depth - model.Outdoor.Sum(o => o.Width * o.Depth), 1),
        SunScore = model.SunScore,
        ComfortScore = model.ComfortScore,
        Theme = model.Theme?.Name,
        Spaces = model.Spaces.OrderBy(s => s.Y).ThenBy(s => s.X).Select(ToDto).ToList(),
        Openings = model.Openings.Select(o => ToDto(model, o)).ToList(),
        Outdoor = model.Outdoor.Select(o => new GetOutdoorDto { Kind = o.Kind, X = o.X, Y = o.Y, Width = o.Width, Depth = o.Depth }).ToList()
    };

    // между прихожей и коридором двери нет, только широкий проём
    private static GetOpeningDto ToDto(Variant model, Opening o)
    {
        var dto = new GetOpeningDto { Id = o.Id, Kind = o.Kind, X = o.X, Y = o.Y, Length = o.Length, Horizontal = o.Horizontal };
        var corridor = model.Spaces.FirstOrDefault(s => s.Kind == RoomKind.Corridor);
        var hall = model.Spaces.FirstOrDefault(s => s.Kind == RoomKind.Hall && o.X > s.X && o.X < s.X + s.Width);
        if (o.Kind != OpeningKind.Door || !o.Horizontal || corridor is null || hall is null) return dto;
        var edge = hall.Y < corridor.Y ? hall.Y + hall.Depth : hall.Y;
        if (Math.Abs(o.Y - edge) > .05) return dto;
        (dto.Kind, dto.X, dto.Length) = (OpeningKind.Arch, Math.Round(hall.X + hall.Width / 2, 2), Math.Round(Math.Min(1.8, hall.Width - .3), 2));
        return dto;
    }

    private static GetSpaceDto ToDto(Space space) => new()
    {
        Id = space.Id,
        Kind = space.Kind,
        Name = space.Name,
        X = space.X,
        Y = space.Y,
        Width = space.Width,
        Depth = space.Depth,
        Area = space.Area,
        SunHours = space.SunHours,
        Floor = space.Floor?.Name,
        FloorColor = space.Floor?.Color,
        Wall = space.Wall?.Name,
        WallColor = space.WallColor,
        Products = space.Products.OrderBy(p => p.Id).Select(ToDto).ToList()
    };

    private static GetPlacedProductDto ToDto(PlacedProduct placed) => new()
    {
        Id = placed.Id,
        ProductId = placed.ProductId,
        Kind = placed.Product.Kind,
        Name = placed.Product.Name,
        X = placed.X,
        Y = placed.Y,
        Rotation = placed.Rotation,
        Width = placed.Product.Width,
        Depth = placed.Product.Depth,
        Height = placed.Product.Height,
        Color = placed.Color
    };
}
