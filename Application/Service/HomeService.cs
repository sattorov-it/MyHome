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

    // Лоиҳаи каси дигар барои мо «вуҷуд надорад» (404), то ҳатто Id-и он маълум нашавад
    public async Task<ApiResponse<GetHomeDto>> GetHomeAsync(int id)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        return home is null ? ApiResponse<GetHomeDto>.NotFound("Лоиҳа") : ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    public async Task<ApiResponse<GetHomeDto>> AddHomeAsync(CreateHomeDto dto)
    {
        var home = new Home { Name = dto.Name.Trim(), OwnerId = currentUser.UserId };
        Fill(home, dto);
        await homeRepository.AddHomeAsync(home);
        return ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    // Агар хоҳишҳо иваз шаванд, планҳои кӯҳна дигар мувофиқ нестанд ва нест мешаванд
    public async Task<ApiResponse<GetHomeDto>> UpdateHomeAsync(int id, UpdateHomeDto dto)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        if (home is null) return ApiResponse<GetHomeDto>.NotFound("Лоиҳа");

        home.Name = dto.Name.Trim();
        home.Rooms.Clear();
        home.Variants.Clear();
        home.ChosenVariantId = null;
        Fill(home, dto);
        await homeRepository.SaveChangesAsync();
        return ApiResponse<GetHomeDto>.Ok(home.ToDto());
    }

    public async Task<ApiResponse<bool>> DeleteHomeAsync(int id)
    {
        var home = await homeRepository.GetHomeAsync(id, currentUser.UserId);
        if (home is null) return ApiResponse<bool>.NotFound("Лоиҳа");

        await homeRepository.DeleteHomeAsync(home);
        return ApiResponse<bool>.Ok(true);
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

    private static void Fill(Home home, CreateHomeDto dto)
    {
        if (dto.Rooms.ContainsKey(RoomKind.Corridor)) throw AppException.Bad("Коридорро барнома худаш месозад");
        if (dto.Rooms.Any(r => r.Value is < 0 or > 10) || dto.Rooms.Sum(r => r.Value) > 20) throw AppException.Bad("Аз ҳар хона то 10 ва ҳамагӣ то 20 хона мумкин аст");
        if (dto.Kind == HomeKind.Apartment && (dto.Pool || dto.Garage)) throw AppException.Bad("Ҳавз ва гараж танҳо дар замин мешаванд");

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
