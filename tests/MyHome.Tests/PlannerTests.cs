using MyHome.Domain.Language;
using MyHome.Domain.Model;
using MyHome.Domain.Planning;

namespace MyHome.Tests;

public class PlannerTests
{
    private static PlanRequest Req(HomeKind kind, double area, Dictionary<RoomKind, int> rooms, bool pool = false, bool garage = false, bool terrace = false, Side side = Side.South) => new(kind, area, 1.5, side, rooms, pool, garage, terrace);

    [Fact]
    public void Six_sotikh_with_pool_three_bedrooms_two_bathrooms()
    {
        var a = HousePlanner.Create(Req(HomeKind.Land, 600, new() { [RoomKind.Bedroom] = 3, [RoomKind.Bathroom] = 2 }, pool: true, garage: true, terrace: true));
        Assert.Equal(3, a.Plans.Count);
        Assert.All(a.Plans, p => { Check(p, "6 сотих"); Assert.Equal(3, p.Outdoor.Count); Assert.Equal(3, p.Rooms.Count(r => r.Kind == RoomKind.Bedroom)); });
    }

    [Fact]
    public void Apartment_150_uses_whole_area()
    {
        var a = HousePlanner.Create(Req(HomeKind.Apartment, 150, new() { [RoomKind.Bedroom] = 3, [RoomKind.Bathroom] = 2, [RoomKind.Office] = 1 }));
        Assert.Equal(3, a.Plans.Count);
        Assert.All(a.Plans, p => { Check(p, "150"); Assert.InRange(p.Width * p.Depth, 147, 150.01); });
    }

    [Fact]
    public void Too_small_gives_a_useful_suggestion()
    {
        var a = HousePlanner.Create(Req(HomeKind.Apartment, 60, new() { [RoomKind.Bedroom] = 3, [RoomKind.Bathroom] = 1 }));
        Assert.Empty(a.Plans);
        Assert.True(a.Suggestion == RoomKind.Bedroom || a.NeededArea > 60);
        var b = HousePlanner.Create(Req(HomeKind.Apartment, 40, new() { [RoomKind.Bedroom] = 6 }));
        Assert.NotNull(b.NeededArea);
        Assert.NotEmpty(HousePlanner.Create(Req(HomeKind.Apartment, b.NeededArea!.Value, new() { [RoomKind.Bedroom] = 6 })).Plans);
    }

    [Fact]
    public void South_front_gets_more_sun_than_north() => Assert.True(HousePlanner.Sun(Side.South, true, false, false) > HousePlanner.Sun(Side.North, true, false, false));

    [Fact]
    public void Random_requests_keep_every_rule()
    {
        var made = 0;
        for (var seed = 0; seed < 600; seed++)
        {
            var rnd = new Random(seed);
            var land = rnd.Next(2) == 0;
            var rooms = new Dictionary<RoomKind, int> { [RoomKind.Bedroom] = rnd.Next(0, 6), [RoomKind.Bathroom] = rnd.Next(1, 4), [RoomKind.Kids] = rnd.Next(0, 3), [RoomKind.Guest] = rnd.Next(0, 2), [RoomKind.Office] = rnd.Next(0, 2), [RoomKind.Storage] = rnd.Next(0, 2) };
            var q = new PlanRequest(land ? HomeKind.Land : HomeKind.Apartment, land ? rnd.Next(200, 2000) : rnd.Next(35, 320), 1 + rnd.NextDouble() * 1.5, (Side)rnd.Next(4), rooms, rnd.Next(2) == 0, rnd.Next(2) == 0, rnd.Next(2) == 0);
            var a = HousePlanner.Create(q);
            if (a.Plans.Count == 0) { Assert.True(a.Suggestion is not null || a.NeededArea is not null, $"seed {seed}: маслиҳат нест"); continue; }
            made++;
            var want = HousePlanner.Complete(rooms);
            foreach (var p in a.Plans)
            {
                Check(p, $"seed {seed}");
                foreach (var (k, n) in want) Assert.True(n == p.Rooms.Count(r => r.Kind == k), $"seed {seed}: {k}");
                if (land) Assert.Equal((q.Pool ? 1 : 0) + (q.Garage ? 1 : 0) + (q.Terrace ? 1 : 0), p.Outdoor.Count);
            }
            Assert.Equal(a.Plans.Count, a.Plans.Select(p => string.Join("|", p.Rooms)).Distinct().Count());
        }
        Assert.True(made > 350, $"Танҳо {made} план сохта шуд");
    }

    [Fact]
    public void Furniture_never_overlaps_and_never_blocks_doors()
    {
        var placed = 0;
        for (var seed = 0; seed < 60; seed++)
        {
            var rnd = new Random(seed);
            var a = HousePlanner.Create(Req(HomeKind.Apartment, rnd.Next(70, 260), new() { [RoomKind.Bedroom] = rnd.Next(1, 4), [RoomKind.Bathroom] = rnd.Next(1, 3) }));
            foreach (var p in a.Plans)
                foreach (var r in p.Rooms.Where(r => Furnisher.Sets.ContainsKey(r.Kind)))
                {
                    var items = Furnisher.Sets[r.Kind].Select((k, i) => new FurnishItem(i, k, k == ProductKind.Bed ? 1.6 : .8, k == ProductKind.Bed ? 2 : .6, 1.2, Furnisher.StandsAtWall(k))).ToList();
                    var res = Furnisher.Arrange(r.Box, p.Openings, items);
                    var boxes = res.Select(x => Furnisher.Box(x.X, x.Y, items[x.ProductId].Width, items[x.ProductId].Depth, x.Rotation)).ToList();
                    for (var i = 0; i < boxes.Count; i++) Assert.Null(Furnisher.Check(r.Box, p.Openings, boxes[i], boxes.Where((_, j) => j != i).Select(b => b.Grow(-.006))));
                    placed += res.Count;
                    if (r.Kind == RoomKind.Bedroom) Assert.Contains(res, x => items[x.ProductId].Kind == ProductKind.Bed);
                }
        }
        Assert.True(placed > 1000);
    }

    private static void Check(Plan p, string id)
    {
        var house = new Rect(0, 0, p.Width, p.Depth);
        Assert.True(Math.Abs(p.Rooms.Sum(r => r.Box.Area) - house.Area) < .05, $"{id}: холигӣ монд");
        for (var i = 0; i < p.Rooms.Count; i++)
        {
            Assert.True(p.Rooms[i].Box.Inside(house), $"{id}: берун");
            for (var j = i + 1; j < p.Rooms.Count; j++) Assert.False(p.Rooms[i].Box.Overlaps(p.Rooms[j].Box), $"{id}: рӯи ҳам");
        }
        var corridor = p.Rooms.Single(r => r.Kind == RoomKind.Corridor).Box;
        foreach (var r in p.Rooms.Where(r => r.Kind != RoomKind.Corridor))
        {
            var rule = RoomRules.All[r.Kind];
            Assert.True(r.Box.Area >= rule.MinArea - .06 && r.Box.W >= rule.MinWidth - .011 && r.Box.Aspect <= rule.MaxAspect + .03, $"{id}: {r.Kind} {r.Box}");
            // Ба коридор мерасад ва дари он дар ҳамон девор аст
            Assert.True(Math.Abs(r.Box.Back - corridor.Y) < .02 || Math.Abs(r.Box.Y - corridor.Back) < .02, $"{id}: {r.Kind} ба коридор намерасад");
            Assert.Contains(p.Openings, o => o.Kind == OpeningKind.Door && o.Horizontal && o.X > r.Box.X && o.X < r.Box.Right && (Math.Abs(o.Y - r.Box.Back) < .02 || Math.Abs(o.Y - r.Box.Y) < .02));
            if (r.Kind != RoomKind.Hall) Assert.Contains(p.Openings, o => o.Kind == OpeningKind.Window && o.X >= r.Box.X - .01 && o.X <= r.Box.Right + .01);
        }
        Assert.Single(p.Openings, o => o.Kind == OpeningKind.Entrance);
        var (l, k) = (p.Rooms.Single(r => r.Kind == RoomKind.Living).Box, p.Rooms.Single(r => r.Kind == RoomKind.Kitchen).Box);
        Assert.True(Math.Abs(l.Y - k.Y) < .01 && (Math.Abs(l.Right - k.X) < .02 || Math.Abs(k.Right - l.X) < .02), $"{id}: ошхона назди зал нест");
        if (p.Rooms.Any(r => r.Kind == RoomKind.Bedroom)) Assert.Contains(p.Rooms, r => r.Kind == RoomKind.Bathroom && p.Rooms.Any(b => b.Kind == RoomKind.Bedroom && b.Front == r.Front));
        var plot = new Rect(0, 0, p.PlotWidth, p.PlotDepth);
        Assert.True(p.House.Inside(plot));
        foreach (var o in p.Outdoor) { Assert.True(o.Box.Inside(plot), id); Assert.False(o.Box.Overlaps(p.House), id); Assert.DoesNotContain(p.Outdoor, x => x != o && x.Box.Overlaps(o.Box)); }
    }
}

public class LanguageTests
{
    [Theory]
    [InlineData("6 sotik zamin doram, baseyn, 3 spalni, 2 tualet", HomeKind.Land, 600, 3, 2, true)]
    [InlineData("6 сотих, ҳавз, 3 хонаи хоб, ду ҳаммом", HomeKind.Land, 600, 3, 2, true)]
    [InlineData("квартира 150 квадрат, 3 спальни и 2 туалета", HomeKind.Apartment, 150, 3, 2, false)]
    [InlineData("apartment 90 m2 with two bedrooms and one bathroom", HomeKind.Apartment, 90, 2, 1, false)]
    [InlineData("Замин 4,5 сотка, се спални, туалет, бассейн", HomeKind.Land, 450, 3, 1, true)]
    public void Understands_four_ways_of_writing(string text, HomeKind kind, double area, int bedrooms, int baths, bool pool)
    {
        var w = WishParser.Parse(text);
        Assert.Equal((kind, area, bedrooms, baths, pool), (w.Kind!.Value, w.AreaM2!.Value, w.Rooms.GetValueOrDefault(RoomKind.Bedroom), w.Rooms.GetValueOrDefault(RoomKind.Bathroom), w.Pool));
    }

    [Fact]
    public void Family_advice()
    {
        var a = FamilyAdvisor.For(new Family(1, 0, 3, 2, true, false));
        Assert.Equal((2, 2, 2, 1), (a.Rooms[RoomKind.Bedroom], a.Rooms[RoomKind.Kids], a.Rooms[RoomKind.Bathroom], a.Rooms[RoomKind.Guest]));
        Assert.NotEmpty(HousePlanner.Create(new PlanRequest(HomeKind.Apartment, a.GoodArea, 1.5, Side.South, a.Rooms, false, false, false)).Plans);
    }
}

public class ChatTests
{
    [Theory]
    [InlineData("диванро кабуд кун", ChatAction.Paint, ProductKind.Sofa, null)]
    [InlineData("divanro kabud kun", ChatAction.Paint, ProductKind.Sofa, null)]
    [InlineData("сделай диван синим", ChatAction.Paint, ProductKind.Sofa, null)]
    [InlineData("make the sofa blue", ChatAction.Paint, ProductKind.Sofa, null)]
    [InlineData("девори ошхонаро сафед кун", ChatAction.Paint, null, RoomKind.Kitchen)]
    [InlineData("ба хонаи хоб шкаф илова кун", ChatAction.Add, ProductKind.Wardrobe, RoomKind.Bedroom)]
    [InlineData("убери телевизор", ChatAction.Remove, ProductKind.Tv, null)]
    [InlineData("add a desk to the office", ChatAction.Add, ProductKind.Desk, RoomKind.Office)]
    [InlineData("услуби миллӣ", ChatAction.SetTheme, null, null)]
    [InlineData("чанд сомонӣ мешавад?", ChatAction.AskCost, null, null)]
    [InlineData("сколько это стоит?", ChatAction.AskCost, null, null)]
    [InlineData("ошхона чанд квадрат аст?", ChatAction.AskSize, null, RoomKind.Kitchen)]
    [InlineData("бекор кун", ChatAction.Undo, null, null)]
    [InlineData("кӣ президенти Амрико аст?", ChatAction.Unknown, null, null)]
    public void Understands_commands(string text, ChatAction action, ProductKind? product, RoomKind? room)
    {
        var c = ChatInterpreter.Interpret(text);
        Assert.Equal((action, product, room), (c.Action, c.Product, c.Room));
    }

    [Theory]
    [InlineData("диванро кабуд кун", Lang.Tg)]
    [InlineData("divanro kabud kun", Lang.Tg)]
    [InlineData("сделай диван синим", Lang.Ru)]
    [InlineData("make the sofa blue", Lang.En)]
    [InlineData("добавь шкаф в спальню", Lang.Ru)]
    public void Detects_language(string text, Lang lang) => Assert.Equal(lang, ChatInterpreter.Detect(text));
}
