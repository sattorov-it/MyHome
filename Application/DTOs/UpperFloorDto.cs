using System.ComponentModel.DataAnnotations;
using Domain.Models;

namespace Application.DTOs;

/// <summary>Комнаты 2 этажа. Пустой список убирает 2 этаж.</summary>
public class UpperFloorDto
{
    [Required]
    public Dictionary<RoomKind, int> Rooms { get; set; } = [];
}
