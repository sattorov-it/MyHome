using Domain.Models;

namespace Domain.Planning;

public record StairFloor(IReadOnlyList<PlannedRoom> Rooms, IReadOnlyList<PlannedOpening> Openings);

/// <summary>
/// Ищет место для лестницы на 2 этаж. Правила те же, что в client/src/plan/stairs.js:
/// если меняете здесь, поменяйте и там.
/// </summary>
public static class StairFinder
{
    private const double Width = 1, Landing = 0.7, Wall = 0.08 + 0.02;
    private static readonly RoomKind[] Allowed = [RoomKind.Living, RoomKind.Hall, RoomKind.Guest, RoomKind.Bedroom, RoomKind.Office, RoomKind.Kitchen, RoomKind.Kids];

    // перед дверью должно оставаться свободно
    private static Rect DoorZone(PlannedOpening o) => o.Horizontal
        ? new(o.X - o.Length / 2 - 0.1, o.Y - 0.9, o.Length + 0.2, 1.8)
        : new(o.X - 0.9, o.Y - o.Length / 2 - 0.1, 1.8, o.Length + 0.2);

    // без допуска на округление, чтобы ответ совпадал с JavaScript
    private static bool Overlaps(Rect a, Rect b) => a.X < b.Right && a.Right > b.X && a.Y < b.Back && a.Back > b.Y;

    /// <summary>Лестница вместе со свободным местом перед ней и после неё: мебель сюда не ставим.</summary>
    public static Rect Zone(Rect stair) => stair.W > stair.D
        ? new(stair.X - Landing, stair.Y, stair.W + 2 * Landing, stair.D)
        : new(stair.X, stair.Y - Landing, stair.W, stair.D + 2 * Landing);

    public static Rect? Find(StairFloor lower, StairFloor upper)
    {
        var doors = lower.Openings.Concat(upper.Openings).Where(o => o.Kind != OpeningKind.Window).Select(DoorZone).ToList();
        var windows = lower.Openings.Concat(upper.Openings).Where(o => o.Kind != OpeningKind.Door).ToList();
        var rooms = lower.Rooms.Where(r => Allowed.Contains(r.Kind)).OrderBy(r => Array.IndexOf(Allowed, r.Kind)).ToList();
        Rect? best = null;
        var bestDark = int.MaxValue;

        foreach (var length in new[] { 3.2, 2.8, 2.4 })
        {
            foreach (var room in rooms)
            {
                foreach (var alongX in new[] { true, false })
                {
                    var free = (alongX ? room.Box.W : room.Box.D) - 2 * Wall;
                    var across = (alongX ? room.Box.D : room.Box.W) - 2 * Wall;
                    if (free < length + 2 * Landing || across < Width + 0.8) continue;
                    for (var side = 0; side < 2; side++)
                        for (var s = 0.0; s <= free - length - 2 * Landing + 0.001; s += 0.1)
                        {
                            var a = (alongX ? room.Box.X : room.Box.Y) + Wall + s + Landing;
                            var b = (alongX ? room.Box.Y : room.Box.X) + Wall + side * (across - Width);
                            var stair = alongX ? new Rect(a, b, length, Width) : new Rect(b, a, Width, length);
                            var zone = alongX ? new Rect(a - Landing, b, length + 2 * Landing, Width) : new Rect(b, a - Landing, Width, length + 2 * Landing);
                            if (doors.Any(d => Overlaps(d, zone))) continue;
                            // весь проём должен быть внутри одной комнаты и на 2 этаже
                            if (!upper.Rooms.Any(u => u.Kind != RoomKind.Corridor && zone.X >= u.Box.X && zone.Y >= u.Box.Y && zone.Right <= u.Box.Right + 0.01 && zone.Back <= u.Box.Back + 0.01)) continue;
                            var dark = windows.Count(o => Overlaps(DoorZone(o), stair));
                            if (dark < bestDark) (best, bestDark) = (stair, dark);
                        }
                    if (bestDark == 0) return best;
                }
            }
            if (best is not null) return best;
        }
        return null;
    }
}
