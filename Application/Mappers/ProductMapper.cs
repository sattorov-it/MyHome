using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class ProductMapper
{
    public static GetProductDto ToDto(this Product model) => new()
    {
        Id = model.Id,
        Kind = model.Kind,
        Name = model.Name,
        Level = model.Level,
        Width = model.Width,
        Depth = model.Depth,
        Height = model.Height,
        Color = model.Color,
        Price = model.Price
    };
}
