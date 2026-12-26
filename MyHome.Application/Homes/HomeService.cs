using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using MyHome.Application.Common;
using MyHome.Application.Plans;
using MyHome.Domain.Language;
using MyHome.Domain.Model;
using MyHome.Domain.Planning;

namespace MyHome.Application.Homes;

/// <summary>AreaM2: барои замин 1 сотих = 100 м².</summary>
public record HomeSaveDto([Required, StringLength(80)] string Name, HomeKind Kind, [Range(20, 10000)] double AreaM2, [Range(0.5, 4)] double PlotRatio, Side Facade, BudgetLevel Budget,
    bool Pool, bool Garage, bool Terrace, [Required] Dictionary<RoomKind, int> Rooms);
public record HomeDto(int Id, string Name, HomeKind Kind, double AreaM2, double Sotikh, double PlotRatio, Side Facade, BudgetLevel Budget, bool Pool, bool Garage, bool Terrace,
    Dictionary<RoomKind, int> Rooms, int VariantCount, int? ChosenVariantId, string? ShareCode, DateTime CreatedAt);
public class HomeQuery : PageQuery { public string? Search { get; set; } public HomeKind? Kind { get; set; } }
public record TextDto([Required, StringLength(500)] string Text);
public record FamilyDto([Range(0, 10)] int Couples, [Range(0, 10)] int SingleAdults, [Range(0, 15)] int Children, [Range(0, 6)] int Elders, bool ManyGuests, bool WorksAtHome);
public record VoteDto(int VariantId, [Required, StringLength(40, MinimumLength = 2)] string VoterName, [Range(1, 5)] int Stars, [StringLength(300)] string? Comment);
public record VoteResultDto(int VariantId, int Number, int Votes, double Average, List<string> Comments);
public record SharedHomeDto(string Name, HomeKind Kind, double AreaM2, List<VariantDto> Variants);

public class HomeService(IAppDbContext db, ICurrentUser me)
{
    public async Task<PagedList<HomeDto>> ListAsync(HomeQuery q)
    {
        var query = db.Homes.AsNoTracking().Where(h => h.OwnerId == me.Id);
        if (q.Kind is { } k) query = query.Where(h => h.Kind == k);
        if (!string.IsNullOrWhiteSpace(q.Search)) { var s = q.Search.Trim().ToLower(); query = query.Where(h => h.Name.ToLower().Contains(s)); }
        var page = await query.Include(h => h.Rooms).Include(h => h.Variants).OrderByDescending(h => h.Id).ToPagedAsync(q);
        return new(page.Items.Select(ToDto).ToList(), page.Page, page.PageSize, page.Total);
    }

    public async Task<HomeDto> GetAsync(int id) => ToDto(await OwnAsync(id, q => q.AsNoTracking().Include(h => h.Rooms).Include(h => h.Variants)));

    public async Task<HomeDto> CreateAsync(HomeSaveDto dto)
    {
        var home = new Home { Name = dto.Name.Trim(), OwnerId = me.Id };
        Fill(home, dto);
        db.Homes.Add(home);
        await db.SaveChangesAsync();
        return await GetAsync(home.Id);
    }

    /// <summary>Агар хоҳишҳо иваз шаванд, планҳои кӯҳна дигар мувофиқ нестанд ва нест мешаванд.</summary>
    public async Task<HomeDto> UpdateAsync(int id, HomeSaveDto dto)
    {
        var home = await OwnAsync(id, q => q.Include(h => h.Rooms).Include(h => h.Variants));
        home.Name = dto.Name.Trim();
        home.Rooms.Clear();
        home.Variants.Clear();
        home.ChosenVariantId = null;
        Fill(home, dto);
        await db.SaveChangesAsync();
        return await GetAsync(id);
    }

    public async Task DeleteAsync(int id) { db.Homes.Remove(await OwnAsync(id)); await db.SaveChangesAsync(); }

    // ---------- Овоздиҳии оила ----------
    public async Task<string> ShareAsync(int id)
    {
        var home = await OwnAsync(id, q => q.Include(h => h.Variants));
        if (home.Variants.Count == 0) throw AppException.Bad("Аввал план созед");
        home.ShareCode ??= Convert.ToHexString(RandomNumberGenerator.GetBytes(8)).ToLowerInvariant();
        await db.SaveChangesAsync();
        return home.ShareCode;
    }

    public async Task StopSharingAsync(int id) { (await OwnAsync(id)).ShareCode = null; await db.SaveChangesAsync(); }

    public async Task<SharedHomeDto> SharedAsync(string code)
    {
        var home = await db.Homes.AsNoTracking().FirstOrDefaultAsync(h => h.ShareCode == code) ?? throw AppException.NotFound("Лоиҳа");
        var variants = await PlanService.Full(db.Variants).AsNoTracking().Where(v => v.HomeId == home.Id).OrderBy(v => v.Number).ToListAsync();
        return new SharedHomeDto(home.Name, home.Kind, home.AreaM2, variants.Select(VariantDto.From).ToList());
    }

    public async Task VoteAsync(string code, VoteDto dto)
    {
        if (!await db.Variants.AnyAsync(v => v.Id == dto.VariantId && v.Home.ShareCode == code)) throw AppException.NotFound("План");
        var name = dto.VoterName.Trim();
        // Як ном барои як план як овоз дорад, овози нав кӯҳнаро иваз мекунад
        var vote = await db.Votes.FirstOrDefaultAsync(v => v.VariantId == dto.VariantId && v.VoterName == name);
        if (vote is null) db.Votes.Add(vote = new Vote { VariantId = dto.VariantId, VoterName = name });
        (vote.Stars, vote.Comment) = (dto.Stars, dto.Comment);
        await db.SaveChangesAsync();
    }

    public async Task<List<VoteResultDto>> VotesAsync(int id)
    {
        await OwnAsync(id);
        var list = await db.Variants.AsNoTracking().Include(v => v.Votes).Where(v => v.HomeId == id).ToListAsync();
        return list.Select(v => new VoteResultDto(v.Id, v.Number, v.Votes.Count, v.Votes.Count == 0 ? 0 : Math.Round(v.Votes.Average(x => x.Stars), 2),
            v.Votes.Where(x => !string.IsNullOrWhiteSpace(x.Comment)).Select(x => $"{x.VoterName}: {x.Comment}").ToList())).OrderByDescending(v => v.Average).ThenByDescending(v => v.Votes).ToList();
    }

    public static ParsedWish Understand(string text) => WishParser.Parse(text);
    public static Advice Advise(FamilyDto f)
    {
        try { return FamilyAdvisor.For(new Family(f.Couples, f.SingleAdults, f.Children, f.Elders, f.ManyGuests, f.WorksAtHome)); }
        catch (ArgumentException e) { throw AppException.Bad(e.Message); }
    }

    /// <summary>Лоиҳаи каси дигар барои мо «вуҷуд надорад» (404), то ҳатто Id-и он маълум нашавад.</summary>
    private async Task<Home> OwnAsync(int id, Func<IQueryable<Home>, IQueryable<Home>>? with = null) =>
        await (with?.Invoke(db.Homes) ?? db.Homes).FirstOrDefaultAsync(h => h.Id == id && h.OwnerId == me.Id) ?? throw AppException.NotFound("Лоиҳа");

    private static void Fill(Home h, HomeSaveDto d)
    {
        if (d.Rooms.ContainsKey(RoomKind.Corridor)) throw AppException.Bad("Коридорро барнома худаш месозад");
        if (d.Rooms.Any(r => r.Value is < 0 or > 10) || d.Rooms.Sum(r => r.Value) > 20) throw AppException.Bad("Аз ҳар хона то 10 ва ҳамагӣ то 20 хона мумкин аст");
        if (d.Kind == HomeKind.Apartment && (d.Pool || d.Garage)) throw AppException.Bad("Ҳавз ва гараж танҳо дар замин мешаванд");
        (h.Kind, h.AreaM2, h.PlotRatio, h.Facade, h.Budget, h.Pool, h.Garage, h.Terrace) = (d.Kind, d.AreaM2, d.PlotRatio, d.Facade, d.Budget, d.Pool, d.Garage, d.Terrace && d.Kind == HomeKind.Land);
        h.Rooms.AddRange(HousePlanner.Complete(d.Rooms).Select(r => new RoomWish { Kind = r.Key, Count = r.Value }));
    }

    private static HomeDto ToDto(Home h) => new(h.Id, h.Name, h.Kind, h.AreaM2, h.AreaM2 / 100, h.PlotRatio, h.Facade, h.Budget, h.Pool, h.Garage, h.Terrace,
        h.Rooms.ToDictionary(r => r.Kind, r => r.Count), h.Variants.Count, h.ChosenVariantId, h.ShareCode, h.CreatedAt);
}
