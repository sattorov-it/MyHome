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

    /// <summary>Новое место. Если сбоку тесно, дом сдвигается. null — не помещается.</summary>
    public static (Rect House, Rect Item)? Place(OutdoorKind kind, OutdoorPlace place, double plotW, double plotD, Rect house, IReadOnlyList<Rect> others)
    {
        var plot = new Rect(0, 0, plotW, plotD);
        if (kind == OutdoorKind.Garage && place != OutdoorPlace.Back)
        {
            var need = Edge + GarageW + Gap;
            var x = house.X;
            if (place == OutdoorPlace.Left && x < need) x = need;
            if (place == OutdoorPlace.Right && plotW - x - house.W < need) x = plotW - need - house.W;
            if (x < 1 - 1e-9 || x + house.W > plotW - 1 + 1e-9) return null;
            var moved = house with { X = Math.Round(x, 2) };
            var r = Garage(moved, place);
            return r.Inside(plot) && !others.Any(o => r.Grow(.5).Overlaps(o) || moved.Grow(.5).Overlaps(o)) ? (moved, r) : null;
        }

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
