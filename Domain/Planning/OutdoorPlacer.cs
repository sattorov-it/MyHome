using Domain.Models;

namespace Domain.Planning;

public enum OutdoorPlace { Left, Right, Back }

/// <summary>Где поставить гараж или бассейн по выбору человека.</summary>
public static class OutdoorPlacer
{
    private const double GarageW = 3.5, GarageD = 6, Gap = .8, Edge = .3;
    private const double Car = 3.9; // перед гаражом стоит машина

    private static Rect Garage(Rect house, OutdoorPlace side) =>
        new(side == OutdoorPlace.Left ? house.X - Gap - GarageW : house.Right + Gap, Math.Round(Math.Max(house.Y, Car), 2), GarageW, GarageD);

    /// <summary>Гараж справа или слева от дома, если там есть место.</summary>
    public static Rect? BesideHouse(Rect house, double plotW, double plotD, IEnumerable<Rect> others)
    {
        foreach (var side in new[] { OutdoorPlace.Right, OutdoorPlace.Left })
        {
            var r = Garage(house, side);
            if (r.Inside(new Rect(0, 0, plotW, plotD)) && !others.Any(o => r.Grow(.5).Overlaps(o))) return r;
        }
        return null;
    }

    // Гараж слева или справа: сначала рядом с домом, потом поуже, а на узком участке - впереди дома в углу
    private static (Rect House, Rect Item)? Side(OutdoorPlace place, Rect plot, Rect house, IReadOnlyList<Rect> others)
    {
        var left = place == OutdoorPlace.Left;
        foreach (var (w, d, gap) in new[] { (GarageW, GarageD, Gap), (GarageW, GarageD, Edge), (3.0, 5.5, Edge) })
        {
            // дом сдвигается в другую сторону, если сбоку тесно
            var need = Edge + w + gap;
            var x = house.X;
            if (left && x < need) x = need;
            if (!left && plot.W - x - house.W < need) x = plot.W - need - house.W;
            if (x < Edge - 1e-9 || x + house.W > plot.W - Edge + 1e-9) continue;
            var moved = house with { X = Math.Round(x, 2) };
            var r = new Rect(Math.Round(left ? moved.X - gap - w : moved.Right + gap, 2), Math.Round(Math.Max(house.Y, Car), 2), w, d);
            if (r.Inside(plot) && !others.Any(o => r.Grow(.3).Overlaps(o) || moved.Grow(.3).Overlaps(o))) return (moved, r);
        }

        foreach (var (w, d) in new[] { (GarageW, GarageD), (3.0, 5.5) })
        {
            // гараж у ворот, дом отодвигается назад
            var r = new Rect(Math.Round(left ? Edge : plot.W - Edge - w, 2), Edge, w, d);
            var moved = house with { Y = Math.Round(Math.Max(house.Y, r.Back + .5), 2) };
            if (r.Inside(plot) && moved.Back + Edge <= plot.D && !others.Any(o => r.Grow(.3).Overlaps(o) || moved.Grow(.3).Overlaps(o))) return (moved, r);
        }
        return null;
    }

    /// <summary>Новое место. Если сбоку тесно, дом сдвигается. null — не помещается.</summary>
    public static (Rect House, Rect Item)? Place(OutdoorKind kind, OutdoorPlace place, double plotW, double plotD, Rect house, IReadOnlyList<Rect> others)
    {
        var plot = new Rect(0, 0, plotW, plotD);
        if (kind == OutdoorKind.Garage && place != OutdoorPlace.Back)
            return Side(place, plot, house, others);

        (double W, double D)[] sizes = kind == OutdoorKind.Pool ? [(4, 8), (8, 4), (3, 6), (6, 3), (3, 4)] : [(GarageW, GarageD), (GarageD, GarageW)];
        foreach (var (w, d) in sizes)
        {
            var x = place switch { OutdoorPlace.Left => 1, OutdoorPlace.Right => plotW - w - 1, _ => (plotW - w) / 2 };
            for (var y = plotD - d - 1; y >= 1; y -= .5)
            {
                var r = new Rect(Math.Round(x, 2), Math.Round(y, 2), w, d);
                if (r.Inside(plot) && !r.Grow(1).Overlaps(house) && !others.Any(o => r.Grow(.8).Overlaps(o))) return (house, r);
            }
        }
        return null;
    }
}
