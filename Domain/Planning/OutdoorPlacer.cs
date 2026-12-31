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

    // Гараж слева или справа рядом с домом; если тесно, поуже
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

        return null;
    }

    /// <summary>
    /// Участок становится шире (площадь та же), чтобы гараж встал рядом с домом.
    /// Возвращает новые размеры участка и новые места дома, террасы, гаража и бассейна.
    /// </summary>
    public static (double PlotW, double PlotD, Rect House, Rect? Terrace, Rect Garage, Rect? Pool)? Widen(
        OutdoorPlace place, double plotW, double plotD, Rect house, Rect? terrace, bool pool)
    {
        var area = plotW * plotD;
        var need = Edge + GarageW + Gap;
        for (var w = Math.Round(plotW + .5, 1); w * w <= area * 2; w = Math.Round(w + .5, 1))
        {
            var d = Math.Round(area / w, 1);
            var middle = (w - house.W) / 2;
            var x = Math.Round(place == OutdoorPlace.Left ? Math.Max(need, middle) : Math.Min(w - need - house.W, middle), 2);
            var moved = house with { X = x, Y = 3 };
            if (x < Edge - 1e-9 || moved.Right + Edge > w + 1e-9 || moved.Back + (terrace?.D ?? 0) + Edge > d) continue;

            Rect? deck = terrace is { } t ? new Rect(Math.Round(t.X - house.X + x, 2), moved.Back, t.W, t.D) : null;
            var garage = Garage(moved, place);
            var taken = new List<Rect> { garage };
            if (deck is { } dk) taken.Add(dk);
            if (!garage.Inside(new Rect(0, 0, w, d))) continue;
            if (!pool) return (w, d, moved, deck, garage, null);
            foreach (var side in new[] { OutdoorPlace.Back, OutdoorPlace.Left, OutdoorPlace.Right })
                if (Place(OutdoorKind.Pool, side, w, d, moved, taken) is { } spot) return (w, d, moved, deck, garage, spot.Item);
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
