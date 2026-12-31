using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;
using Domain.Planning;

namespace Application.Services;

public class PlanService(IHomeRepository homeRepository, IVariantRepository variantRepository, IDesignService designService, ICurrentUserService currentUser, PlanHistory history) : IPlanService
{
    public async Task<ApiResponse<List<GetVariantDto>>> GenerateAsync(int homeId)
    {
        var home = await homeRepository.GetHomeAsync(homeId, currentUser.UserId) ?? throw AppException.NotFound("Проект");
        var rooms = home.Rooms.Where(r => r.Floor == 1).ToDictionary(r => r.Kind, r => r.Count);
        var answer = HousePlanner.Create(new PlanRequest(home.Kind, home.AreaM2, home.PlotRatio, home.Facade, rooms, home.Pool, home.Garage, home.Terrace));
        if (answer.Plans.Count == 0)
            throw AppException.Bad(answer.Suggestion is { } k ? $"Столько комнат не помещается. Совет: уберите одну комнату «{RoomRules.All[k].Name}»."
                : answer.NeededArea is { } a ? $"Столько комнат не помещается. Для них нужно примерно {a} м²." : "Для такого размера план не получился");

        var ground = answer.Plans.Select((p, i) => ToEntity(p, i + 1)).ToList();
        var upperRooms = home.Rooms.Where(r => r.Floor == 2).ToDictionary(r => r.Kind, r => r.Count);
        if (upperRooms.Count > 0) ground.ForEach(WidenCorridor);
        var upper = upperRooms.Count == 0 ? [] : ground.Select(g => Upper(g, home.Facade, upperRooms)).ToList();
        home.Variants.Clear();
        home.ChosenVariantId = null;
        home.Variants.AddRange(ground.Concat(upper));
        await homeRepository.SaveChangesAsync();
        return await GetPlansAsync(homeId);
    }

    // 2 этаж строится над каждым вариантом 1 этажа, того же размера
    public async Task<ApiResponse<List<GetVariantDto>>> SetUpperAsync(int homeId, UpperFloorDto dto)
    {
        var home = await homeRepository.GetHomeAsync(homeId, currentUser.UserId) ?? throw AppException.NotFound("Проект");
        var rooms = dto.Rooms.Where(r => r.Value != 0).ToDictionary(r => r.Key, r => r.Value);
        if (rooms.Count > 0 && home.Kind == HomeKind.Apartment) throw AppException.Bad("2 этаж можно построить только в доме на участке");
        if (rooms.ContainsKey(RoomKind.Corridor)) throw AppException.Bad("Коридор программа делает сама");
        if (rooms.Any(r => r.Value is < 0 or > 10) || rooms.Sum(r => r.Value) > 20) throw AppException.Bad("Можно до 10 комнат каждого вида и всего до 20");

        var ground = (await variantRepository.GetByHomeAsync(homeId)).Where(v => v.Floor == 1).ToList();
        if (rooms.Count > 0 && ground.Count == 0) throw AppException.Bad("Сначала создайте план");
        // сначала строим, и только потом меняем: если не поместилось, всё останется как было
        if (rooms.Count > 0) ground.ForEach(WidenCorridor);
        var upper = rooms.Count == 0 ? [] : ground.Select(g => Upper(g, home.Facade, rooms)).ToList();

        home.Rooms.RemoveAll(r => r.Floor == 2);
        home.Rooms.AddRange(rooms.Select(r => new RoomWish { Kind = r.Key, Count = r.Value, Floor = 2 }));
        home.Variants.RemoveAll(v => v.Floor == 2);
        home.Variants.AddRange(upper);
        await homeRepository.SaveChangesAsync();

        // стиль 2 этажа такой же, как у 1 этажа
        foreach (var v in upper)
            if (ground.First(g => g.Number == v.Number).Theme is { } theme)
            {
                await designService.SetThemeAsync(await OwnAsync(v.Id), theme.Code);
                await variantRepository.SaveChangesAsync();
            }
        return await GetPlansAsync(homeId);
    }

    private static Variant Upper(Variant ground, Side facade, IReadOnlyDictionary<RoomKind, int> rooms)
    {
        var lower = ToStairFloor(ground);
        var corridor = ground.Spaces.First(s => s.Kind == RoomKind.Corridor);
        var plan = HousePlanner.CreateUpper(ground.Width, ground.Depth, facade, rooms, p => StairFinder.Find(lower, new StairFloor(p.Rooms, p.Openings)) is not null,
                corridor.Y, corridor.Depth)
            ?? throw AppException.Bad("Эти комнаты не помещаются на 2 этаже. Уберите одну или добавьте другую");
        var v = ToEntity(plan, ground.Number);
        v.Floor = 2;
        v.Spaces.First(s => s.Kind == RoomKind.Hall).Name = "Холл"; // на 2 этаже входа нет
        (v.PlotWidth, v.PlotDepth, v.HouseX, v.HouseY) = (ground.PlotWidth, ground.PlotDepth, ground.HouseX, ground.HouseY);
        return v;
    }

    // лестница стоит в коридоре, поэтому для 2 этажа коридор должен быть широким
    private static void WidenCorridor(Variant v)
    {
        var corridor = v.Spaces.First(s => s.Kind == RoomKind.Corridor);
        var more = Math.Round(StairFinder.Corridor - corridor.Depth, 2);
        if (more <= 0) return;
        var back = v.Spaces.Where(s => s.Y > corridor.Y + .01).ToList();
        var front = v.Spaces.Where(s => s != corridor && !back.Contains(s)).ToList();

        // сначала пробуем сделать дом чуть длиннее: комнаты и мебель не меняются
        var house = new Rect(v.HouseX, v.HouseY, v.Width, v.Depth + more);
        var terraces = v.Outdoor.Where(o => o.Kind == OutdoorKind.Terrace).ToList();
        var fits = v.Home.Kind == HomeKind.Land && house.Back + .3 <= v.PlotDepth
            && terraces.All(o => o.Y + more + o.Depth <= v.PlotDepth)
            && !terraces.Any(t => v.Outdoor.Except(terraces).Any(o => new Rect(t.X, t.Y + more, t.Width, t.Depth).Overlaps(new Rect(o.X, o.Y, o.Width, o.Depth))))
            && !v.Outdoor.Except(terraces).Any(o => house.Grow(.3).Overlaps(new Rect(o.X, o.Y, o.Width, o.Depth)));
        if (fits)
        {
            back.ForEach(s => s.Y = Math.Round(s.Y + more, 2));
            terraces.ForEach(o => o.Y = Math.Round(o.Y + more, 2));
            v.Depth = Math.Round(v.Depth + more, 2);
        }
        else
        {
            // иначе берём место у комнат заднего или переднего ряда
            var row = back.Min(s => s.Depth) >= front.Min(s => s.Depth) ? back : front;
            if (row.Min(s => s.Depth) - more < RoomRules.MinRowDepth) throw AppException.Bad("В коридоре не хватает места для лестницы. Выберите участок побольше.");
            foreach (var s in row)
            {
                s.Depth = Math.Round(s.Depth - more, 2);
                if (row == back) s.Y = Math.Round(s.Y + more, 2);
            }
            if (row == front) corridor.Y = Math.Round(corridor.Y - more, 2);
        }
        corridor.Depth = StairFinder.Corridor;
        RebuildOpenings(v);
        if (!fits) foreach (var s in v.Spaces) Rearrange(v, s);
    }

    public static StairFloor ToStairFloor(Variant v) =>
        new(v.Spaces.Select(s => new PlannedRoom(s.Kind, Box(s), true, s.SunHours)).ToList(), Openings(v));

    public async Task<ApiResponse<List<GetVariantDto>>> GetPlansAsync(int homeId)
    {
        if (await homeRepository.GetHomeAsync(homeId, currentUser.UserId) is null) return ApiResponse<List<GetVariantDto>>.NotFound("Проект");

        var variants = await variantRepository.GetByHomeAsync(homeId);
        return ApiResponse<List<GetVariantDto>>.Ok(variants.Select(v => v.ToDto()).ToList());
    }

    public async Task<ApiResponse<GetVariantDto>> GetPlanAsync(int id)
    {
        var variant = await variantRepository.GetVariantAsync(id, currentUser.UserId);
        return variant is null ? ApiResponse<GetVariantDto>.NotFound("План") : ApiResponse<GetVariantDto>.Ok(variant.ToDto());
    }

    public async Task<ApiResponse<bool>> ChooseAsync(int id)
    {
        var v = await OwnAsync(id);
        v.Home.ChosenVariantId = id;
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<bool>> RenameSpaceAsync(int id, int spaceId, RenameSpaceDto dto)
    {
        var v = await OwnAsync(id);
        await history.RememberAsync(v);
        var space = v.Spaces.FirstOrDefault(s => s.Id == spaceId) ?? throw AppException.NotFound("Комната");
        space.Name = dto.Name.Trim();
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    // Переносит стену между двумя соседями. Минимальные правила те же, что при создании
    public async Task<ApiResponse<GetVariantDto>> MoveWallAsync(int id, MoveWallDto dto)
    {
        var v = await OwnAsync(id);
        await history.RememberAsync(v);
        var left = v.Spaces.FirstOrDefault(s => s.Id == dto.LeftSpaceId && s.Kind != RoomKind.Corridor) ?? throw AppException.NotFound("Комната");
        var right = v.Spaces.FirstOrDefault(s => s != left && Math.Abs(s.Y - left.Y) < .02 && Math.Abs(s.X - (left.X + left.Width)) < .02 && s.Kind != RoomKind.Corridor) ?? throw AppException.Bad("Это внешняя стена, её нельзя переносить");
        var shift = Math.Round(dto.ShiftM, 2);
        foreach (var (s, w) in new[] { (left, left.Width + shift), (right, right.Width - shift) })
        {
            var r = RoomRules.All[s.Kind];
            if (w < r.MinWidth - 1e-9 || w * s.Depth < r.MinArea - 1e-9) throw AppException.Bad($"Комната «{s.Name}» станет слишком маленькой: минимум {r.MinArea} м² и ширина {r.MinWidth} м");
            if (Math.Max(w / s.Depth, s.Depth / w) > r.MaxAspect + 1e-9) throw AppException.Bad($"Комната «{s.Name}» станет слишком длинной и узкой");
        }
        var other = (await variantRepository.GetByHomeAsync(v.HomeId)).FirstOrDefault(x => x.Number == v.Number && x.Floor != v.Floor);
        var hadStair = other is not null && HasStair(v, other);
        var old = (LeftWidth: left.Width, RightX: right.X, RightWidth: right.Width);
        left.Width = Math.Round(left.Width + shift, 2);
        right.X = Math.Round(right.X + shift, 2);
        right.Width = Math.Round(right.Width - shift, 2);
        // Двери и окна пересчитываются, мебель этих двух комнат уже не подходит
        RebuildOpenings(v);
        if (hadStair && !HasStair(v, other!))
        {
            (left.Width, right.X, right.Width) = old;
            RebuildOpenings(v);
            throw AppException.Bad("Так не получится: для лестницы на 2 этаж не останется места.");
        }
        left.Products.Clear();
        right.Products.Clear();
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    public async Task<ApiResponse<GetVariantDto>> ResizeRoomAsync(int id, ResizeRoomDto dto)
    {
        var v = await OwnAsync(id);
        await history.RememberAsync(v);
        var space = v.Spaces.FirstOrDefault(s => s.Id == dto.SpaceId && s.Kind != RoomKind.Corridor) ?? throw AppException.NotFound("Комната");
        var other = (await variantRepository.GetByHomeAsync(v.HomeId)).FirstOrDefault(x => x.Number == v.Number && x.Floor != v.Floor);
        if (Resize(v, space, dto.AreaM2, other) is { } error) throw AppException.Bad(error);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    /// <summary>Меняет площадь комнаты. Возвращает null или объяснение, почему нельзя.</summary>
    /// <param name="other">Другой этаж: после изменения для лестницы должно остаться место.</param>
    public static string? Resize(Variant v, Space space, double area, Variant? other)
    {
        var row = v.Spaces.Where(s => s.Kind != RoomKind.Corridor && Math.Abs(s.Y - space.Y) < .02).OrderBy(s => s.X).ToList();
        var (widths, min, max) = RoomResizer.Resize(row.Select(s => (s.Kind, s.Width)).ToList(), row.IndexOf(space), space.Depth, area);
        if (widths is null) return $"«{space.Name}» может быть от {min:0.#} до {max:0.#} м².";

        var hadStair = other is not null && HasStair(v, other);
        var old = v.Spaces.ToDictionary(s => s, s => (s.X, s.Width));
        var x = row[0].X;
        for (var i = 0; i < row.Count; i++)
        {
            (row[i].X, row[i].Width) = (Math.Round(x, 2), widths[i]);
            x += widths[i];
        }
        RebuildOpenings(v);
        if (hadStair && !HasStair(v, other!))
        {
            foreach (var s in row) (s.X, s.Width) = old[s];
            RebuildOpenings(v);
            return "Так не получится: для лестницы на 2 этаж не останется места.";
        }
        foreach (var s in row.Where(s => old[s] != (s.X, s.Width))) Rearrange(v, s);
        return null;
    }

    public static void RebuildOpenings(Variant v)
    {
        v.Openings.Clear();
        v.Openings.AddRange(HousePlanner.Openings(ToPlanned(v), v.Width, v.Floor == 2).Select(ToEntity));
    }

    private static bool HasStair(Variant v, Variant other) =>
        StairFinder.Find(ToStairFloor(v.Floor == 1 ? v : other), ToStairFloor(v.Floor == 1 ? other : v)) is not null;

    // та же мебель расставляется заново; что не помещается, убирается
    private static void Rearrange(Variant v, Space s)
    {
        var old = s.Products.ToList();
        var items = old.Select((p, i) => new FurnishItem(i, p.Product.Kind, p.Product.Width, p.Product.Depth, p.Product.Height, Furnisher.StandsAtWall(p.Product.Kind))).ToList();
        var places = Furnisher.Arrange(Box(s), Openings(v), items).ToDictionary(p => p.ProductId);
        for (var i = 0; i < old.Count; i++)
            if (places.TryGetValue(i, out var place)) (old[i].X, old[i].Y, old[i].Rotation) = (place.X, place.Y, place.Rotation);
            else s.Products.Remove(old[i]);
    }

    public async Task<ApiResponse<GetVariantDto>> PlaceOutdoorAsync(int id, PlaceOutdoorDto dto)
    {
        var v = await OwnAsync(id);
        await history.RememberAsync(v);
        var item = v.Outdoor.FirstOrDefault(o => o.Kind == dto.Kind && o.Kind != OutdoorKind.Terrace) ?? throw AppException.NotFound("Постройка");
        var others = v.Outdoor.Where(o => o != item).ToList();
        var house = new Rect(v.HouseX, v.HouseY, v.Width, v.Depth);
        // терраса двигается вместе с домом, поэтому её проверяем отдельно
        var terraces = others.Where(o => o.Kind == OutdoorKind.Terrace).ToList();
        var fixedItems = others.Except(terraces).Select(o => new Rect(o.X, o.Y, o.Width, o.Depth)).ToList();
        var found = OutdoorPlacer.Place(dto.Kind, dto.Place, v.PlotWidth, v.PlotDepth, house, fixedItems);
        // если гаражу мешает бассейн, переносим бассейн на другое место
        var pool = others.FirstOrDefault(o => o.Kind == OutdoorKind.Pool);
        if (found is null && dto.Kind == OutdoorKind.Garage && pool is not null
            && OutdoorPlacer.Place(dto.Kind, dto.Place, v.PlotWidth, v.PlotDepth, house, []) is { } free)
        {
            var taken = terraces.Select(t => new Rect(t.X + free.House.X - v.HouseX, t.Y + free.House.Y - v.HouseY, t.Width, t.Depth)).Append(free.Item).ToList();
            foreach (var place in new[] { OutdoorPlace.Back, OutdoorPlace.Left, OutdoorPlace.Right })
                if (OutdoorPlacer.Place(OutdoorKind.Pool, place, v.PlotWidth, v.PlotDepth, free.House, taken) is { } spot)
                {
                    (pool.X, pool.Y, pool.Width, pool.Depth) = (spot.Item.X, spot.Item.Y, spot.Item.W, spot.Item.D);
                    fixedItems = [spot.Item];
                    found = free;
                    break;
                }
        }
        // терраса не должна выйти за участок или налезть на другие постройки
        var fits = found is { } f0 && !terraces.Any(t =>
        {
            var deck = new Rect(t.X + f0.House.X - v.HouseX, t.Y + f0.House.Y - v.HouseY, t.Width, t.Depth);
            return deck.Back > v.PlotDepth + .01 || fixedItems.Append(f0.Item).Any(o => deck.Overlaps(o));
        });
        if (!fits && dto.Kind == OutdoorKind.Garage && dto.Place != OutdoorPlace.Back)
        {
            await WidenPlotAsync(v, dto.Place);
            await variantRepository.SaveChangesAsync();
            return ApiResponse<GetVariantDto>.Ok(v.ToDto());
        }
        if (!fits) throw AppException.Bad("Здесь не помещается. Выберите другое место.");
        var (moved, box) = found!.Value;
        var (dx, dy) = (moved.X - v.HouseX, moved.Y - v.HouseY);
        terraces.ForEach(t => (t.X, t.Y) = (Math.Round(t.X + dx, 2), Math.Round(t.Y + dy, 2)));
        (v.HouseX, v.HouseY) = (moved.X, moved.Y);
        (item.X, item.Y, item.Width, item.Depth) = (box.X, box.Y, box.W, box.D);
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    // «Отменить»: вернуть план, каким он был до последнего изменения (оба этажа)
    public async Task<ApiResponse<GetVariantDto>> UndoAsync(int id)
    {
        var v = await OwnAsync(id);
        var floors = new List<Variant> { v };
        foreach (var other in (await variantRepository.GetByHomeAsync(v.HomeId)).Where(x => x.Number == v.Number && x.Id != v.Id))
            floors.Add(await OwnAsync(other.Id));
        await history.UndoAsync(floors);
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
    }

    // участок слишком узкий: делаем его шире (площадь та же), чтобы гараж встал рядом с домом
    private async Task WidenPlotAsync(Variant v, OutdoorPlace place)
    {
        var terrace = v.Outdoor.FirstOrDefault(o => o.Kind == OutdoorKind.Terrace);
        var pool = v.Outdoor.FirstOrDefault(o => o.Kind == OutdoorKind.Pool);
        var garage = v.Outdoor.First(o => o.Kind == OutdoorKind.Garage);
        var plan = OutdoorPlacer.Widen(place, v.PlotWidth, v.PlotDepth, new Rect(v.HouseX, v.HouseY, v.Width, v.Depth),
                terrace is null ? null : new Rect(terrace.X, terrace.Y, terrace.Width, terrace.Depth), pool is not null)
            ?? throw AppException.Bad("Участок слишком мал: гараж рядом с домом не помещается. Увеличьте площадь.");

        Move(garage, plan.Garage);
        if (terrace is not null && plan.Terrace is { } deck) Move(terrace, deck);
        if (pool is not null && plan.Pool is { } water) Move(pool, water);
        (v.PlotWidth, v.PlotDepth, v.HouseX, v.HouseY) = (plan.PlotW, plan.PlotD, plan.House.X, plan.House.Y);
        // у 2 этажа участок тот же
        foreach (var other in (await variantRepository.GetByHomeAsync(v.HomeId)).Where(x => x.Number == v.Number && x.Id != v.Id))
        {
            var upper = await OwnAsync(other.Id);
            (upper.PlotWidth, upper.PlotDepth, upper.HouseX, upper.HouseY) = (v.PlotWidth, v.PlotDepth, v.HouseX, v.HouseY);
        }

        static void Move(OutdoorItem item, Rect r) => (item.X, item.Y, item.Width, item.Depth) = (r.X, r.Y, r.W, r.D);
    }

    private async Task<Variant> OwnAsync(int id) =>
        await variantRepository.GetVariantAsync(id, currentUser.UserId) ?? throw AppException.NotFound("План");

    public static List<PlannedRoom> ToPlanned(Variant v)
    {
        var corridorY = v.Spaces.First(s => s.Kind == RoomKind.Corridor).Y;
        return v.Spaces.OrderBy(s => s.X).Select(s => new PlannedRoom(s.Kind, Box(s), s.Y < corridorY, s.SunHours)).ToList();
    }
    public static List<PlannedOpening> Openings(Variant v) => v.Openings.Select(o => new PlannedOpening(o.Kind, o.X, o.Y, o.Length, o.Horizontal)).ToList();
    public static Rect Box(Space s) => new(s.X, s.Y, s.Width, s.Depth);
    private static Opening ToEntity(PlannedOpening o) => new() { Kind = o.Kind, X = o.X, Y = o.Y, Length = o.Length, Horizontal = o.Horizontal };

    private static Variant ToEntity(Plan p, int number)
    {
        var same = p.Rooms.GroupBy(r => r.Kind).ToDictionary(g => g.Key, g => g.Count());
        var used = new Dictionary<RoomKind, int>();
        string Name(RoomKind k)
        {
            var name = k == RoomKind.Corridor ? "Коридор" : RoomRules.All[k].Name;
            used[k] = used.GetValueOrDefault(k) + 1;
            return same[k] > 1 ? $"{name} {used[k]}" : name;
        }
        return new Variant
        {
            Number = number, Width = p.Width, Depth = p.Depth, PlotWidth = p.PlotWidth, PlotDepth = p.PlotDepth, HouseX = p.House.X, HouseY = p.House.Y, SunScore = p.SunScore, ComfortScore = p.ComfortScore,
            Spaces = p.Rooms.Select(r => new Space { Kind = r.Kind, Name = Name(r.Kind), X = r.Box.X, Y = r.Box.Y, Width = r.Box.W, Depth = r.Box.D, SunHours = r.SunHours }).ToList(),
            Openings = p.Openings.Select(ToEntity).ToList(),
            Outdoor = p.Outdoor.Select(o => new OutdoorItem { Kind = o.Kind, X = o.Box.X, Y = o.Box.Y, Width = o.Box.W, Depth = o.Box.D }).ToList()
        };
    }
}
