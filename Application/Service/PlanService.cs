using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;
using Domain.Planning;

namespace Application.Services;

public class PlanService(IHomeRepository homeRepository, IVariantRepository variantRepository, ICurrentUserService currentUser) : IPlanService
{
    public async Task<ApiResponse<List<GetVariantDto>>> GenerateAsync(int homeId)
    {
        var home = await homeRepository.GetHomeAsync(homeId, currentUser.UserId) ?? throw AppException.NotFound("Проект");
        var rooms = home.Rooms.ToDictionary(r => r.Kind, r => r.Count);
        var answer = HousePlanner.Create(new PlanRequest(home.Kind, home.AreaM2, home.PlotRatio, home.Facade, rooms, home.Pool, home.Garage, home.Terrace));
        if (answer.Plans.Count == 0)
            throw AppException.Bad(answer.Suggestion is { } k ? $"Столько комнат не помещается. Совет: уберите одну комнату «{RoomRules.All[k].Name}»."
                : answer.NeededArea is { } a ? $"Столько комнат не помещается. Для них нужно примерно {a} м²." : "Для такого размера план не получился");

        home.Variants.Clear();
        home.ChosenVariantId = null;
        home.Variants.AddRange(answer.Plans.Select((p, i) => ToEntity(p, i + 1)));
        await homeRepository.SaveChangesAsync();
        return await GetPlansAsync(homeId);
    }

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
        var space = v.Spaces.FirstOrDefault(s => s.Id == spaceId) ?? throw AppException.NotFound("Комната");
        space.Name = dto.Name.Trim();
        await variantRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    // Переносит стену между двумя соседями. Минимальные правила те же, что при создании
    public async Task<ApiResponse<GetVariantDto>> MoveWallAsync(int id, MoveWallDto dto)
    {
        var v = await OwnAsync(id);
        var left = v.Spaces.FirstOrDefault(s => s.Id == dto.LeftSpaceId && s.Kind != RoomKind.Corridor) ?? throw AppException.NotFound("Комната");
        var right = v.Spaces.FirstOrDefault(s => s != left && Math.Abs(s.Y - left.Y) < .02 && Math.Abs(s.X - (left.X + left.Width)) < .02 && s.Kind != RoomKind.Corridor) ?? throw AppException.Bad("Это внешняя стена, её нельзя переносить");
        var shift = Math.Round(dto.ShiftM, 2);
        foreach (var (s, w) in new[] { (left, left.Width + shift), (right, right.Width - shift) })
        {
            var r = RoomRules.All[s.Kind];
            if (w < r.MinWidth - 1e-9 || w * s.Depth < r.MinArea - 1e-9) throw AppException.Bad($"Комната «{s.Name}» станет слишком маленькой: минимум {r.MinArea} м² и ширина {r.MinWidth} м");
            if (Math.Max(w / s.Depth, s.Depth / w) > r.MaxAspect + 1e-9) throw AppException.Bad($"Комната «{s.Name}» станет слишком длинной и узкой");
        }
        left.Width = Math.Round(left.Width + shift, 2);
        right.X = Math.Round(right.X + shift, 2);
        right.Width = Math.Round(right.Width - shift, 2);
        // Двери и окна пересчитываются, мебель этих двух комнат уже не подходит
        v.Openings.Clear();
        v.Openings.AddRange(HousePlanner.Openings(ToPlanned(v), v.Width).Select(ToEntity));
        left.Products.Clear();
        right.Products.Clear();
        await variantRepository.SaveChangesAsync();
        return ApiResponse<GetVariantDto>.Ok(v.ToDto());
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
