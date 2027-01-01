using Domain.Models;

namespace Domain.Planning;

/// <param name="Wall">Стоит спинкой к стене. Если нет — в середине комнаты.</param>
public record FurnishItem(int ProductId, ProductKind Kind, double Width, double Depth, double Height, bool Wall);
public record FurnishPlace(int ProductId, double X, double Y, int Rotation);

/// <summary>Расставляет мебель автоматически: двери открываются, окна не закрыты, предметы не накладываются.</summary>
public static class Furnisher
{
    public static readonly IReadOnlyDictionary<RoomKind, ProductKind[]> Sets = new Dictionary<RoomKind, ProductKind[]>
    {
        [RoomKind.Living] = [ProductKind.Sofa, ProductKind.Tv, ProductKind.CoffeeTable, ProductKind.Bookshelf],
        [RoomKind.Kitchen] = [ProductKind.Fridge, ProductKind.Stove, ProductKind.Sink, ProductKind.KitchenCabinet, ProductKind.DiningTable],
        [RoomKind.Bedroom] = [ProductKind.Bed, ProductKind.Wardrobe, ProductKind.Nightstand],
        [RoomKind.Kids] = [ProductKind.KidsBed, ProductKind.Desk, ProductKind.Wardrobe],
        [RoomKind.Guest] = [ProductKind.Dastarkhan, ProductKind.Bookshelf],
        [RoomKind.Office] = [ProductKind.Desk, ProductKind.Bookshelf],
        [RoomKind.Bathroom] = [ProductKind.Toilet, ProductKind.Basin, ProductKind.Shower, ProductKind.Washer],
        [RoomKind.Hall] = [ProductKind.ShoeRack],
        [RoomKind.Storage] = [ProductKind.Shelf],
        [RoomKind.Gym] = [ProductKind.Treadmill, ProductKind.ExerciseBike, ProductKind.DumbbellRack, ProductKind.BenchPress, ProductKind.YogaMat]
    };

    // В большой комнате (от MinArea м²) ставим ещё несколько предметов, чтобы не было пусто
    private static readonly Dictionary<RoomKind, (double MinArea, ProductKind[] Kinds)> Extra = new()
    {
        [RoomKind.Living] = (22, [ProductKind.Sofa, ProductKind.Bookshelf, ProductKind.Wardrobe]),
        [RoomKind.Kitchen] = (16, [ProductKind.KitchenCabinet, ProductKind.Shelf]),
        [RoomKind.Bedroom] = (15, [ProductKind.Desk, ProductKind.Bookshelf, ProductKind.Nightstand]),
        [RoomKind.Kids] = (15, [ProductKind.KidsBed, ProductKind.Bookshelf]),
        [RoomKind.Guest] = (18, [ProductKind.Sofa, ProductKind.Wardrobe]),
        [RoomKind.Office] = (12, [ProductKind.Sofa, ProductKind.Bookshelf]),
        [RoomKind.Hall] = (9, [ProductKind.Wardrobe, ProductKind.Shelf]),
        [RoomKind.Storage] = (6, [ProductKind.Shelf]),
        [RoomKind.Gym] = (14, [ProductKind.PunchingBag, ProductKind.PullUpBar])
    };

    /// <summary>Что поставить в комнату такого размера.</summary>
    public static ProductKind[] SetFor(RoomKind kind, double area) =>
        Extra.TryGetValue(kind, out var more) && area >= more.MinArea ? [.. Sets[kind], .. more.Kinds] : Sets[kind];

    public static bool StandsAtWall(ProductKind k) => k is not (ProductKind.CoffeeTable or ProductKind.Rug or ProductKind.DiningTable or ProductKind.Dastarkhan or ProductKind.YogaMat or ProductKind.TennisTable);

    /// <param name="room">Комната в координатах плана.</param>
    public static List<FurnishPlace> Arrange(Rect room, IReadOnlyList<PlannedOpening> openings, IReadOnlyList<FurnishItem> items)
    {
        var result = new List<FurnishPlace>();
        var busy = new List<Rect>(Doors(room, openings));
        var windows = Windows(room, openings);
        var fronts = new List<Rect>(); // проход перед уже поставленной мебелью
        foreach (var it in items)
        {
            (Rect Box, int Rotation)? best = null;
            var bestScore = double.MinValue;
            foreach (var (box, rot) in Candidates(room, it))
            {
                if (busy.Any(b => b.Overlaps(box)) || fronts.Any(f => f.Overlaps(box))) continue;
                if (it.Height > .95 && windows.Any(w => w.Overlaps(box))) continue;
                var front = FrontZone(box, rot, it.Wall ? .5 : 0);
                if (it.Wall && (!front.Inside(new Rect(0, 0, room.W, room.D)) || busy.Skip(Doors(room, openings).Count).Any(b => b.Overlaps(front)))) continue;
                var score = Score(room, box, it, busy);
                if (score > bestScore + 1e-9) (best, bestScore) = ((box, rot), score);
            }
            if (best is not { } p) continue; // нет места, этот предмет не ставим
            busy.Add(p.Box);
            if (it.Wall) fronts.Add(FrontZone(p.Box, p.Rotation, .5));
            result.Add(new(it.ProductId, Math.Round(p.Box.X + p.Box.W / 2, 3), Math.Round(p.Box.Y + p.Box.D / 2, 3), p.Rotation));
        }
        return result;
    }

    /// <summary>Ручная проверка: человек сам передвинул мебель.</summary>
    public static string? Check(Rect room, IReadOnlyList<PlannedOpening> openings, Rect box, IEnumerable<Rect> others)
    {
        if (!box.Inside(new Rect(0, 0, room.W, room.D))) return "Мебель выходит за пределы комнаты";
        if (Doors(room, openings).Any(d => d.Overlaps(box))) return "Мебель загораживает дверь";
        return others.Any(o => o.Overlaps(box)) ? "Здесь уже стоит другая мебель" : null;
    }

    public static Rect Box(double x, double y, double w, double d, int rotation)
    {
        var (a, b) = rotation % 180 == 0 ? (w, d) : (d, w);
        return new Rect(x - a / 2, y - b / 2, a, b);
    }

    private static double Score(Rect room, Rect box, FurnishItem it, List<Rect> busy)
    {
        double cx = box.X + box.W / 2, cy = box.Y + box.D / 2;
        if (!it.Wall) return -Math.Abs(cx - room.W / 2) - Math.Abs(cy - room.D / 2);
        if (it.Kind is ProductKind.Bed or ProductKind.Sofa or ProductKind.Tv) return -Math.Min(Math.Abs(cx - room.W / 2), Math.Abs(cy - room.D / 2)) + (busy.Count > 0 ? .1 * Math.Abs(cy - room.D / 2) : 0);
        return Math.Abs(cx - room.W / 2) + Math.Abs(cy - room.D / 2); // остальные — в угол
    }

    private static IEnumerable<(Rect, int)> Candidates(Rect room, FurnishItem it)
    {
        const double step = .1;
        if (!it.Wall)
        {
            foreach (var rot in new[] { 0, 90 })
            {
                var (w, d) = rot == 0 ? (it.Width, it.Depth) : (it.Depth, it.Width);
                for (var x = .4; x + w <= room.W - .4 + 1e-9; x += step)
                    for (var y = .4; y + d <= room.D - .4 + 1e-9; y += step) yield return (new Rect(x, y, w, d), rot);
            }
            yield break;
        }
        for (var x = 0.0; x + it.Width <= room.W + 1e-9; x += step)
        {
            if (it.Depth > room.D) break;
            yield return (new Rect(x, 0, it.Width, it.Depth), 0);
            yield return (new Rect(x, room.D - it.Depth, it.Width, it.Depth), 180);
        }
        for (var y = 0.0; y + it.Width <= room.D + 1e-9; y += step)
        {
            if (it.Depth > room.W) break;
            yield return (new Rect(0, y, it.Depth, it.Width), 90);
            yield return (new Rect(room.W - it.Depth, y, it.Depth, it.Width), 270);
        }
    }

    public static Rect FrontZone(Rect b, int rot, double m) => rot switch
    {
        0 => new Rect(b.X, b.Back, b.W, m), 180 => new Rect(b.X, b.Y - m, b.W, m),
        90 => new Rect(b.Right, b.Y, m, b.D), _ => new Rect(b.X - m, b.Y, m, b.D)
    };

    /// <summary>Мешает ли предмет этой двери или окну (окно закрывает только высокая мебель).</summary>
    public static bool Blocks(Rect room, PlannedOpening o, Rect box, double height) =>
        (o.Kind != OpeningKind.Window || height > .95)
        && (o.Kind == OpeningKind.Window ? Windows(room, [o]) : Doors(room, [o])).Any(z => z.Overlaps(box));

    // перед дверью должно быть столько места, чтобы она открылась полностью
    private static List<Rect> Doors(Rect room, IReadOnlyList<PlannedOpening> o) =>
        o.Where(x => x.Kind != OpeningKind.Window).SelectMany(x => Zones(room, [x with { Length = x.Length + .06 }], Math.Max(.85, x.Length))).ToList();
    private static List<Rect> Windows(Rect room, IReadOnlyList<PlannedOpening> o) => Zones(room, o.Where(x => x.Kind == OpeningKind.Window), .3);

    private static List<Rect> Zones(Rect room, IEnumerable<PlannedOpening> openings, double depth)
    {
        const double e = .02;
        var list = new List<Rect>();
        foreach (var o in openings)
        {
            double x = o.X - room.X, y = o.Y - room.Y, h = o.Length / 2;
            if (o.Horizontal && x > -e && x < room.W + e)
            {
                if (Math.Abs(y) < e) list.Add(new Rect(x - h, 0, o.Length, depth));
                else if (Math.Abs(y - room.D) < e) list.Add(new Rect(x - h, room.D - depth, o.Length, depth));
            }
            else if (!o.Horizontal && y > -e && y < room.D + e)
            {
                if (Math.Abs(x) < e) list.Add(new Rect(0, y - h, depth, o.Length));
                else if (Math.Abs(x - room.W) < e) list.Add(new Rect(room.W - depth, y - h, depth, o.Length));
            }
        }
        return list;
    }
}
