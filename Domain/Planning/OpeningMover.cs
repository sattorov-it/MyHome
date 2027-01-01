using Domain.Models;

namespace Domain.Planning;

/// <summary>Перенос окна или двери мышью. Те же правила в front/src/plan/geometry.js.</summary>
public static class OpeningMover
{
    /// <summary>Ближайшее к точке (x, y) место на стене, куда можно поставить этот проём.</summary>
    public static PlannedOpening? Snap(IReadOnlyList<PlannedRoom> rooms, double width, double depth, PlannedOpening o, double x, double y)
    {
        PlannedOpening? best = null;
        var bestFar = double.MaxValue;
        foreach (var r in rooms)
        {
            if (r.Kind == RoomKind.Corridor && o.Kind != OpeningKind.Window) continue;
            foreach (var (horizontal, line) in new[] { (true, r.Box.Y), (true, r.Box.Back), (false, r.Box.X), (false, r.Box.Right) })
            {
                var outer = Math.Abs(line) < .02 || Math.Abs(line - (horizontal ? depth : width)) < .02;
                // окна — на внешних стенах, двери — между комнатами, вход — спереди
                if (o.Kind == OpeningKind.Window && !outer) continue;
                if (o.Kind == OpeningKind.Door && outer) continue;
                if (o.Kind == OpeningKind.Entrance && !(horizontal && Math.Abs(line) < .02)) continue;
                var (from, to) = horizontal ? (r.Box.X, r.Box.Right) : (r.Box.Y, r.Box.Back);
                if (to - from < o.Length + .1) continue;
                var center = Math.Round(Math.Clamp(horizontal ? x : y, from + o.Length / 2 + .05, to - o.Length / 2 - .05), 2);
                var (px, py) = horizontal ? (center, Math.Round(line, 2)) : (Math.Round(line, 2), center);
                var far = Math.Sqrt((px - x) * (px - x) + (py - y) * (py - y));
                if (far < bestFar) (best, bestFar) = (o with { X = px, Y = py, Horizontal = horizontal }, far);
            }
        }
        return best;
    }

    public static bool Overlap(PlannedOpening a, PlannedOpening b) => a.Horizontal == b.Horizontal
        && Math.Abs(a.Horizontal ? a.Y - b.Y : a.X - b.X) < .03
        && Math.Abs(a.Horizontal ? a.X - b.X : a.Y - b.Y) < (a.Length + b.Length) / 2 + .05;

    /// <summary>Из коридора можно дойти до каждой комнаты.</summary>
    public static bool AllReachable(IReadOnlyList<PlannedRoom> rooms, IReadOnlyList<PlannedOpening> openings)
    {
        var doors = openings.Where(o => o.Kind is OpeningKind.Door or OpeningKind.Arch)
            .Select(o => rooms.Where(r => Touches(r.Box, o)).ToList()).ToList();
        var reached = rooms.Where(r => r.Kind == RoomKind.Corridor).ToHashSet();
        for (var i = 0; i < rooms.Count; i++)
            foreach (var pair in doors.Where(d => d.Any(reached.Contains)))
                reached.UnionWith(pair);
        return reached.Count == rooms.Count;
    }

    private static bool Touches(Rect r, PlannedOpening o) => o.Horizontal
        ? o.X > r.X && o.X < r.Right && (Math.Abs(o.Y - r.Y) < .03 || Math.Abs(o.Y - r.Back) < .03)
        : o.Y > r.Y && o.Y < r.Back && (Math.Abs(o.X - r.X) < .03 || Math.Abs(o.X - r.Right) < .03);
}
