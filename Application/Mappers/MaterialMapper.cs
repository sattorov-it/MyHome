using Application.DTOs;
using Domain.Models;

namespace Application.Mappers;

public static class MaterialMapper
{
    public static GetMaterialDto ToDto(this Material model) => new()
    {
        Id = model.Id,
        Surface = model.Surface,
        Name = model.Name,
        Level = model.Level,
        Color = model.Color,
        PricePerM2 = model.PricePerM2
    };
}
