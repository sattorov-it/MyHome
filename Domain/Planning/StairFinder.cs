using Domain.Models;

namespace Domain.Planning;

public record StairFloor(IReadOnlyList<PlannedRoom> Rooms, IReadOnlyList<PlannedOpening> Openings);

/// <summary>
/// Ищет место для лестницы на 2 этаж. Правила те же, что в front/src/plan/stairs.js:
/// если меняете здесь, поменяйте и там.
/// </summary>
public static class StairFinder
{
    private const double Width = 1, Landing = 0.7;
    /// <summary>В таком широком коридоре помещается лестница и проходы с двух сторон.</summary>
    public const double Corridor = 2.6;

    /// <summary>Лестница вместе со свободным местом перед ней и после неё: мебель сюда не ставим.</summary>
    public static Rect Zone(Rect stair) => new(stair.X - Landing, stair.Y, stair.W + 2 * Landing, stair.D);

    /// <summary>Лестница всегда стоит посередине коридора. Если коридор узкий — места нет.</summary>
    public static Rect? Find(StairFloor lower, StairFloor upper)
    {
        var a = lower.Rooms.FirstOrDefault(r => r.Kind == RoomKind.Corridor)?.Box;
        var b = upper.Rooms.FirstOrDefault(r => r.Kind == RoomKind.Corridor)?.Box;
        if (a is not { } low || b is not { } up) return null;
        double front = Math.Max(low.Y, up.Y), back = Math.Min(low.Back, up.Back);
        var length = Math.Min(3.2, low.W - 2 * Landing);
        if (back - front < Corridor - .01 || length < 2.4) return null;
        return new Rect(low.X + (low.W - length) / 2, (front + back - Width) / 2, length, Width);
    }
}
