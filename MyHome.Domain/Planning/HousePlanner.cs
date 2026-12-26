using MyHome.Domain.Model;

namespace MyHome.Domain.Planning;

public record PlanRequest(HomeKind Kind, double AreaM2, double PlotRatio, Side Facade, IReadOnlyDictionary<RoomKind, int> Rooms, bool Pool, bool Garage, bool Terrace);
public record PlannedRoom(RoomKind Kind, Rect Box, bool Front, double SunHours);
public record PlannedOpening(OpeningKind Kind, double X, double Y, double Length, bool Horizontal);
public record PlannedOutdoor(OutdoorKind Kind, Rect Box);
public record Plan(double Width, double Depth, IReadOnlyList<PlannedRoom> Rooms, IReadOnlyList<PlannedOpening> Openings, double PlotWidth, double PlotDepth, Rect House, IReadOnlyList<PlannedOutdoor> Outdoor, int SunScore, int ComfortScore);
/// <param name="Suggestion">Агар нағунҷад: чиро кам кардан лозим.</param>
/// <param name="NeededArea">Агар нағунҷад: тахминан чанд м² лозим.</param>
public record PlanAnswer(IReadOnlyList<Plan> Plans, RoomKind? Suggestion, double? NeededArea);

/// <summary>
/// Усули «ду қатор»: хона аз қатори пеш, коридор ва қатори қафо иборат аст.
/// Аз худи шакл маълум мешавад, ки ҳар хона ҳам ба коридор (дар) ва ҳам ба берун (тиреза) мерасад,
/// ва ҳеҷ кас аз дохили хонаи хоби дигарон намегузарад.
/// Барнома тақсимҳо, таносубҳо ва тартибҳоро месанҷад ва беҳтаринашонро аз рӯи офтоб ва роҳатӣ интихоб мекунад.
/// </summary>
public static class HousePlanner
{
    private sealed record Candidate(double W, double D, double FrontDepth, List<(RoomKind Kind, double Width)> Front, List<(RoomKind Kind, double Width)> Back, double Sun, double Comfort, string Key)
    {
        public double Score => Sun * .45 + Comfort * .55;
    }

    public static PlanAnswer Create(PlanRequest q, int count = 3)
    {
        var rooms = Complete(q.Rooms);
        var plans = Find(q, rooms, count);
        if (plans.Count > 0) return new PlanAnswer(plans, null, null);

        // Кадом як хонаро кам кунем, то ғунҷад?
        RoomKind[] order = [RoomKind.Storage, RoomKind.Office, RoomKind.Guest, RoomKind.Kids, RoomKind.Bathroom, RoomKind.Bedroom];
        foreach (var k in order)
        {
            var n = rooms.GetValueOrDefault(k);
            if (n == 0 || (k == RoomKind.Bathroom && n == 1)) continue;
            var less = new Dictionary<RoomKind, int>(rooms) { [k] = n - 1 };
            if (Find(q, less, 1).Count > 0) return new PlanAnswer([], k, null);
        }
        for (var a = q.AreaM2 * 1.05; a < 20000; a *= 1.05)
            if (Find(q with { AreaM2 = a }, rooms, 1).Count > 0) return new PlanAnswer([], null, Math.Ceiling(a));
        return new PlanAnswer([], null, null);
    }

    /// <summary>Даҳлез, зал, ошхона ва як ҳаммом дар ҳар хона ҳатмист.</summary>
    public static Dictionary<RoomKind, int> Complete(IReadOnlyDictionary<RoomKind, int> wish)
    {
        var r = wish.Where(p => p.Value > 0 && p.Key != RoomKind.Corridor).ToDictionary(p => p.Key, p => p.Value);
        r[RoomKind.Hall] = r[RoomKind.Living] = r[RoomKind.Kitchen] = 1;
        r[RoomKind.Bathroom] = Math.Max(1, r.GetValueOrDefault(RoomKind.Bathroom));
        return r;
    }

    private static List<Plan> Find(PlanRequest q, Dictionary<RoomKind, int> rooms, int count)
    {
        var result = new List<Plan>();
        if (q.Kind == HomeKind.Apartment)
        {
            foreach (var c in Distinct(Search(q.AreaM2, rooms, q.Facade), count)) result.Add(Build(c, q.Facade, c.W, c.D, new Rect(0, 0, c.W, c.D), []));
            return result;
        }
        var plotW = R(Math.Sqrt(q.AreaM2 / q.PlotRatio), .1);
        var plotD = R(q.AreaM2 / plotW, .1);
        var wanted = rooms.Sum(p => RoomRules.All[p.Key].Target * p.Value) * 1.14;
        for (var scale = 1.0; scale >= .5; scale -= .08)
        {
            var area = Math.Min(wanted * scale, q.AreaM2 * .5);
            foreach (var c in Distinct(Search(area, rooms, q.Facade).Where(c => PlaceOutside(q, c, plotW, plotD) is not null), count))
            {
                var (house, outdoor) = PlaceOutside(q, c, plotW, plotD)!.Value;
                result.Add(Build(c, q.Facade, plotW, plotD, house, outdoor));
            }
            if (result.Count > 0) return result;
        }
        return result;
    }

    /// <summary>Аз рӯйхати беҳтаринҳо онҳоеро мегирем, ки воқеан аз ҳам фарқ мекунанд.</summary>
    private static IEnumerable<Candidate> Distinct(IEnumerable<Candidate> all, int count) =>
        all.OrderByDescending(c => c.Score).ThenBy(c => c.Key, StringComparer.Ordinal).DistinctBy(c => c.Key).Take(count);

    private static IEnumerable<Candidate> Search(double area, Dictionary<RoomKind, int> rooms, Side facade)
    {
        var others = rooms.Where(p => p.Key is not (RoomKind.Hall or RoomKind.Living or RoomKind.Kitchen)).OrderBy(p => p.Key).ToList();
        foreach (var split in Splits(others, 0))
            foreach (var pairInFront in new[] { true, false })
            {
                var front = Order(split.Select(s => (s.Kind, s.Front)), pairInFront, true);
                var back = Order(split.Select(s => (s.Kind, s.Back)), !pairInFront, false);
                if (back.Count == 0) continue;
                // Ҳеҷ набошад як ҳаммом дар ҳамон қаторе бошад, ки хонаи хоб ҳаст
                if (rooms.GetValueOrDefault(RoomKind.Bedroom) > 0 && !(HasBoth(front) || HasBoth(back))) continue;
                Candidate? best = null;
                for (var ratio = .7; ratio <= 2.6; ratio += .1)
                    if (Fit(area, ratio, front, back, facade, pairInFront) is { } c && (best is null || c.Score > best.Score)) best = c;
                if (best is not null) yield return best;
            }
    }

    private static bool HasBoth(List<RoomKind> row) => row.Contains(RoomKind.Bathroom) && row.Contains(RoomKind.Bedroom);

    private static IEnumerable<List<(RoomKind Kind, int Front, int Back)>> Splits(List<KeyValuePair<RoomKind, int>> items, int i)
    {
        if (i == items.Count) { yield return []; yield break; }
        for (var f = 0; f <= items[i].Value; f++)
            foreach (var rest in Splits(items, i + 1))
                yield return [(items[i].Key, f, items[i].Value - f), .. rest];
    }

    /// <summary>Зал ва ошхона ҳамеша паҳлӯи ҳам, ҳаммом дар байни хонаҳои хоб.</summary>
    private static List<RoomKind> Order(IEnumerable<(RoomKind Kind, int Count)> items, bool withPair, bool withHall)
    {
        var list = items.SelectMany(x => Enumerable.Repeat(x.Kind, x.Count)).ToList();
        var small = list.Where(k => k is RoomKind.Bathroom or RoomKind.Storage).ToList();
        var big = list.Where(k => k is not (RoomKind.Bathroom or RoomKind.Storage)).ToList();
        var row = new List<RoomKind>();
        if (withPair) row.AddRange([RoomKind.Living, RoomKind.Kitchen]);
        if (withHall) row.Add(RoomKind.Hall);
        for (int i = 0, s = 0; i < big.Count || s < small.Count; i++)
        {
            if (i < big.Count) row.Add(big[i]);
            if (s < small.Count) row.Add(small[s++]);
        }
        return row;
    }

    private static Candidate? Fit(double area, double ratio, List<RoomKind> front, List<RoomKind> back, Side facade, bool pairInFront)
    {
        var w = R(Math.Sqrt(area * ratio), .05);
        var d = R(area / w, .05);
        var usable = d - RoomRules.CorridorWidth;
        double t1 = front.Sum(k => RoomRules.All[k].Target), t2 = back.Sum(k => RoomRules.All[k].Target);
        var d1 = R(Math.Clamp(usable * t1 / (t1 + t2), RoomRules.MinRowDepth, Math.Max(RoomRules.MinRowDepth, usable - RoomRules.MinRowDepth)), .05);
        var d2 = usable - d1;
        if (d2 < RoomRules.MinRowDepth - 1e-9) return null;
        if (Widths(front, w, d1) is not { } f || Widths(back, w, d2) is not { } b) return null;

        double sun = 0, sunMax = 0, shape = 0;
        foreach (var (row, depth, isFront) in new[] { (f, d1, true), (b, d2, false) })
            for (var i = 0; i < row.Count; i++)
            {
                var rule = RoomRules.All[row[i].Kind];
                sun += rule.SunWeight * Math.Min(8, Sun(facade, isFront, i == 0, i == row.Count - 1));
                sunMax += rule.SunWeight * 8;
                var a = row[i].Width * depth;
                var aspect = Math.Max(row[i].Width / depth, depth / row[i].Width);
                shape += Math.Min(1, a / rule.Target) * .5 + Math.Max(0, 1 - (aspect - 1) / (rule.MaxAspect - 1)) * .5;
            }
        var key = (pairInFront ? "P" : "Q") + string.Join(",", front.Order()) + "|" + string.Join(",", back.Order());
        return new Candidate(w, d, d1, f, b, sunMax == 0 ? 50 : 100 * sun / sunMax, 100 * shape / (f.Count + b.Count), key);
    }

    /// <summary>Барҳоро мувофиқи масоҳати дилхоҳ тақсим мекунад, вале ҳеҷ яке аз ҳадди ақал кам намешавад.</summary>
    private static List<(RoomKind Kind, double Width)>? Widths(List<RoomKind> row, double total, double depth)
    {
        var min = row.Select(k => { var r = RoomRules.All[k]; return Math.Ceiling(Math.Max(Math.Max(r.MinWidth, r.MinArea / depth), depth / r.MaxAspect) / .05 - 1e-9) * .05; }).ToArray();
        if (min.Sum() > total + 1e-9) return null;
        var fixedMin = new bool[row.Count];
        var w = new double[row.Count];
        while (true)
        {
            var free = total - Enumerable.Range(0, row.Count).Where(i => fixedMin[i]).Sum(i => min[i]);
            var targets = Enumerable.Range(0, row.Count).Where(i => !fixedMin[i]).Sum(i => RoomRules.All[row[i]].Target);
            var again = false;
            for (var i = 0; i < row.Count; i++)
            {
                w[i] = fixedMin[i] ? min[i] : free * RoomRules.All[row[i]].Target / targets;
                if (!fixedMin[i] && w[i] < min[i] - 1e-9) { fixedMin[i] = true; again = true; }
            }
            if (!again) break;
        }
        // Яклухт то 5 см, фарқро хонаи калонтарин мегирад
        for (var i = 0; i < w.Length; i++) w[i] = Math.Max(min[i], Math.Floor(w[i] / .05 + 1e-9) * .05);
        var big = Array.IndexOf(w, w.Max());
        w[big] += total - w.Sum();
        for (var i = 0; i < w.Length; i++)
            if (w[i] < min[i] - 1e-9 || Math.Max(w[i] / depth, depth / w[i]) > RoomRules.All[row[i]].MaxAspect + 1e-6) return null;
        return row.Zip(w, (k, x) => (k, Math.Round(x, 2))).ToList();
    }

    private static (Rect, List<PlannedOutdoor>)? PlaceOutside(PlanRequest q, Candidate c, double plotW, double plotD)
    {
        const double border = 1.5;
        var plot = new Rect(0, 0, plotW, plotD);
        double[] xs = [border, R((plotW - c.W) / 2, .1), R(plotW - border - c.W, .1)];
        double[] ys = [3, 5, 7.5, 9];
        foreach (var y in ys)
            foreach (var x in xs)
            {
                var house = new Rect(x, y, c.W, c.D);
                if (!house.Grow(border).Inside(plot)) continue;
                var items = new List<PlannedOutdoor>();
                if (q.Terrace)
                {
                    var t = new Rect(house.X, house.Back, Math.Min(6, c.W), 2.5);
                    if (!t.Inside(plot)) continue;
                    items.Add(new(OutdoorKind.Terrace, t));
                }
                if (q.Garage && !Put(OutdoorKind.Garage, [(3.5, 6), (6, 3.5)], .8, 0, false)) continue;
                if (q.Pool && !Put(OutdoorKind.Pool, [(4, 8), (8, 4), (3, 6), (6, 3)], 2, 1, true)) continue;
                return (house, items);

                bool Put(OutdoorKind kind, (double W, double D)[] sizes, double fromHouse, double fromBorder, bool fromBack)
                {
                    foreach (var (w, d) in sizes)
                        for (var i = 0.0; i <= plotD - d; i += .5)
                            for (var j = 0.0; j <= plotW - w; j += .5)
                            {
                                var r = new Rect(R(j, .1), R(fromBack ? plotD - d - i : i, .1), w, d);
                                if (!r.Grow(fromBorder).Inside(plot) || r.Grow(fromHouse).Overlaps(house) || items.Any(o => r.Grow(1).Overlaps(o.Box))) continue;
                                items.Add(new(kind, r));
                                return true;
                            }
                    return false;
                }
            }
        return null;
    }

    private static Plan Build(Candidate c, Side facade, double plotW, double plotD, Rect house, List<PlannedOutdoor> outdoor)
    {
        var rooms = new List<PlannedRoom>();
        void Row(List<(RoomKind Kind, double Width)> row, double y, double depth, bool front)
        {
            var x = 0.0;
            for (var i = 0; i < row.Count; i++)
            {
                var last = i == row.Count - 1;
                var w = last ? Math.Round(c.W - x, 2) : row[i].Width;
                rooms.Add(new(row[i].Kind, new Rect(Math.Round(x, 2), Math.Round(y, 2), w, Math.Round(depth, 2)), front, Sun(facade, front, i == 0, last)));
                x += w;
            }
        }
        Row(c.Front, 0, c.FrontDepth, true);
        Row(c.Back, c.FrontDepth + RoomRules.CorridorWidth, c.D - c.FrontDepth - RoomRules.CorridorWidth, false);
        rooms.Add(new(RoomKind.Corridor, new Rect(0, c.FrontDepth, c.W, RoomRules.CorridorWidth), true, 0));
        return new Plan(c.W, c.D, rooms, Openings(rooms, c.W), plotW, plotD, house, outdoor, (int)Math.Round(c.Sun), (int)Math.Round(c.Comfort));
    }

    /// <summary>Дарҳо ва тирезаҳо. Баъди кӯчонидани девор ҳам ҳамин функсия даъват мешавад.</summary>
    public static List<PlannedOpening> Openings(IReadOnlyList<PlannedRoom> rooms, double width)
    {
        var list = new List<PlannedOpening>();
        foreach (var r in rooms.Where(r => r.Kind != RoomKind.Corridor))
        {
            var (inner, outer) = r.Front ? (r.Box.Back, r.Box.Y) : (r.Box.Y, r.Box.Back);
            var center = r.Box.X + r.Box.W / 2;
            var small = r.Kind is RoomKind.Bathroom or RoomKind.Storage;
            list.Add(new(OpeningKind.Door, M(r.Box.X + Math.Min(r.Box.W / 2, .8)), M(inner), small ? .8 : .9, true));
            if (r.Kind == RoomKind.Hall) { list.Add(new(OpeningKind.Entrance, M(center), M(outer), 1.1, true)); continue; }
            list.Add(new(OpeningKind.Window, M(center), M(outer), small ? .6 : M(Math.Clamp(r.Box.W * .5, 1.0, 2.6)), true));
            if (small || r.Box.D < 3) continue;
            if (r.Box.X < 1e-6) list.Add(new(OpeningKind.Window, 0, M(r.Box.Y + r.Box.D / 2), 1.4, false));
            if (r.Box.Right > width - 1e-6) list.Add(new(OpeningKind.Window, width, M(r.Box.Y + r.Box.D / 2), 1.4, false));
        }
        var living = rooms.First(r => r.Kind == RoomKind.Living).Box;
        var kitchen = rooms.First(r => r.Kind == RoomKind.Kitchen).Box;
        list.Add(new(OpeningKind.Door, M(Math.Max(living.X, kitchen.X)), M(living.Y + living.D / 2), 1.2, false));
        return list;
    }

    /// <summary>Тахминан чанд соат офтоби рост медарояд.</summary>
    public static double Sun(Side facade, bool front, bool leftCorner, bool rightCorner)
    {
        var main = front ? facade : Turn(facade, 2);
        var hours = Hours(main);
        // Аз кӯча нигоҳ кунем: тарафи чапи хона
        if (leftCorner) hours += Hours(Turn(facade, 1)) * .5;
        if (rightCorner) hours += Hours(Turn(facade, 3)) * .5;
        return Math.Round(Math.Min(10, hours), 1);
    }

    private static Side Turn(Side s, int quarter) => (Side)(((int)s + quarter) % 4);
    private static double Hours(Side s) => s switch { Side.South => 7, Side.East => 4.5, Side.West => 4.5, _ => 1 };
    private static double R(double v, double step) => Math.Round(Math.Floor(v / step + 1e-9) * step, 2);
    private static double M(double v) => Math.Round(v, 2);
}
