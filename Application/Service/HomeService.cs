using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Filters;
using Domain.Interfaces;
using Domain.Language;
using Domain.Models;
using Domain.Planning;

namespace Application.Services;

public class HomeService(IHomeRepository homeRepository, ICurrentUserService currentUser) : IHomeService
{
    public async Task<PagedResponse<List<GetHomeDto>>> GetHomesAsync(HomeFilter filter)
    {
        var (homes, totalRecords) = await homeRepository.GetHomesAsync(currentUser.UserId, filter);
        return new PagedResponse<List<GetHomeDto>>(homes.Select(h => h.ToDto()).ToList(), filter.Page, filter.PageSize, totalRecords);
    }

    // Чужой проект для нас «не существует» (404), чтобы не раскрывать даже его Id
    public async Task<ApiResponse<GetHomeDto>> GetHomeAsync(int id)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        return home is null ? ApiResponse<GetHomeDto>.NotFound("Проект") : ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    public async Task<ApiResponse<GetHomeDto>> AddHomeAsync(CreateHomeDto dto)
    {
        var home = new Home { Name = dto.Name.Trim(), OwnerId = currentUser.UserId };
        Fill(home, dto);
        await homeRepository.AddHomeAsync(home);
        return ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    // Если пожелания меняются, старые планы уже не подходят и удаляются
    public async Task<ApiResponse<GetHomeDto>> UpdateHomeAsync(int id, UpdateHomeDto dto)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        if (home is null) return ApiResponse<GetHomeDto>.NotFound("Проект");

        home.Name = dto.Name.Trim();
        if (SamePlan(home, dto)) home.Budget = dto.Budget; // название и бюджет планы не меняют
        else
        {
            // комнаты 2 этажа сохраняются; в квартире 2 этажа нет
            home.Rooms.RemoveAll(r => r.Floor == 1 || dto.Kind == HomeKind.Apartment);
            home.Variants.Clear();
            home.ChosenVariantId = null;
            Fill(home, dto);
        }
        await homeRepository.SaveChangesAsync();
        return ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    public async Task<ApiResponse<bool>> DeleteHomeAsync(int id)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        if (home is null) return ApiResponse<bool>.NotFound("Проект");

        await homeRepository.DeleteHomeAsync(home);
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<GetHomeDto>> SetExteriorAsync(int id, ExteriorDto dto)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        if (home is null) return ApiResponse<GetHomeDto>.NotFound("Проект");

        home.RoofShape = dto.RoofShape;
        home.RoofColor = dto.RoofColor;
        home.HouseColor = dto.HouseColor;
        home.FenceKind = dto.FenceKind;
        home.FenceColor = dto.FenceColor;
        home.TerraceKind = dto.TerraceKind;
        await homeRepository.SaveChangesAsync();
        return ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    public ApiResponse<ParsedWish> Understand(TextDto dto) => ApiResponse<ParsedWish>.Ok(WishParser.Parse(dto.Text));

    public ApiResponse<Advice> Advise(FamilyDto dto)
    {
        try
        {
            var family = new Family(dto.Couples, dto.SingleAdults, dto.Children, dto.Elders, dto.ManyGuests, dto.WorksAtHome);
            return ApiResponse<Advice>.Ok(FamilyAdvisor.For(family));
        }
        catch (ArgumentException e)
        {
            throw AppException.Bad(e.Message);
        }
    }

    private static bool SamePlan(Home home, CreateHomeDto dto)
    {
        var old = home.Rooms.Where(r => r.Floor == 1 && r.Count > 0).ToDictionary(r => r.Kind, r => r.Count);
        var next = HousePlanner.Complete(dto.Rooms).Where(r => r.Value > 0).ToDictionary(r => r.Key, r => r.Value);
        return home.Kind == dto.Kind && home.AreaM2 == dto.AreaM2 && home.PlotRatio == dto.PlotRatio && home.Facade == dto.Facade
            && home.Pool == dto.Pool && home.Garage == dto.Garage && home.Terrace == (dto.Terrace && dto.Kind == HomeKind.Land)
            && old.Count == next.Count && old.All(r => next.GetValueOrDefault(r.Key) == r.Value);
    }

    private static void Fill(Home home, CreateHomeDto dto)
    {
        if (dto.Rooms.Keys.Any(k => !Enum.IsDefined(k))) throw AppException.Bad("Такого вида комнаты нет");
        if (dto.Rooms.ContainsKey(RoomKind.Corridor)) throw AppException.Bad("Коридор программа делает сама");
        if (dto.Rooms.Any(r => r.Value is < 0 or > 10) || dto.Rooms.Sum(r => r.Value) > 20) throw AppException.Bad("Можно до 10 комнат каждого вида и всего до 20");
        if (dto.Kind == HomeKind.Apartment && (dto.Pool || dto.Garage)) throw AppException.Bad("Бассейн и гараж бывают только на участке");

        home.Kind = dto.Kind;
        home.AreaM2 = dto.AreaM2;
        home.PlotRatio = dto.PlotRatio;
        home.Facade = dto.Facade;
        home.Budget = dto.Budget;
        home.Pool = dto.Pool;
        home.Garage = dto.Garage;
        home.Terrace = dto.Terrace && dto.Kind == HomeKind.Land;
        home.Rooms.AddRange(HousePlanner.Complete(dto.Rooms).Select(r => new RoomWish { Kind = r.Key, Count = r.Value }));
    }
}
