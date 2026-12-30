using Domain.Models;

namespace Domain.Planning;

/// <param name="Target">Желаемая площадь, м².</param>
/// <param name="MaxAspect">Отношение длины к ширине не больше этого.</param>
/// <param name="SunWeight">Насколько комнате важно солнце, от 0 до 3.</param>
public record RoomRule(double MinArea, double MinWidth, double Target, double MaxAspect, int SunWeight, string Name);

public static class RoomRules
{
    public static readonly IReadOnlyDictionary<RoomKind, RoomRule> All = new Dictionary<RoomKind, RoomRule>
    {
        [RoomKind.Hall] = new(3.5, 1.4, 6, 3.4, 0, "Прихожая"),
        [RoomKind.Living] = new(15, 3.0, 26, 2.4, 3, "Зал"),
        [RoomKind.Kitchen] = new(7.5, 2.2, 14, 2.6, 1, "Кухня"),
        [RoomKind.Bedroom] = new(9.5, 2.5, 15, 2.4, 2, "Спальня"),
        [RoomKind.Kids] = new(9, 2.4, 13, 2.4, 3, "Детская"),
        [RoomKind.Guest] = new(14, 2.9, 22, 2.4, 1, "Гостевая"),
        [RoomKind.Office] = new(6.5, 2.1, 10, 2.6, 1, "Кабинет"),
        [RoomKind.Bathroom] = new(3.2, 1.4, 5.5, 3.6, 0, "Ванная"),
        [RoomKind.Storage] = new(2.4, 1.1, 4, 4.2, 0, "Кладовая"),
        [RoomKind.Gym] = new(10, 2.6, 16, 2.4, 1, "Спортзал")
    };
    public const double CorridorWidth = 1.2;
    public const double WallHeight = 2.8;
    public const double MinRowDepth = 2.5;
}

public readonly record struct Rect(double X, double Y, double W, double D)
{
    public double Right => X + W;
    public double Back => Y + D;
    public double Area => W * D;
    public double Aspect => Math.Max(W / D, D / W);
    private const double E = 1e-6;
    public bool Overlaps(Rect o) => X < o.Right - E && o.X < Right - E && Y < o.Back - E && o.Y < Back - E;
    public bool Inside(Rect o) => X >= o.X - E && Y >= o.Y - E && Right <= o.Right + E && Back <= o.Back + E;
    public Rect Grow(double m) => new(X - m, Y - m, W + 2 * m, D + 2 * m);
}
