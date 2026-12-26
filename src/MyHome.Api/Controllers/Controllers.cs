using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using MyHome.Application.Chat;
using MyHome.Application.Common;
using MyHome.Application.Design;
using MyHome.Application.Homes;
using MyHome.Application.Plans;
using MyHome.Domain.Language;
using MyHome.Domain.Model;
using MyHome.Domain.Planning;
using MyHome.Infrastructure.Identity;

namespace MyHome.Api.Controllers;

[ApiController, Authorize, Route("api/v1/[controller]"), Produces("application/json")]
public abstract class ApiController : ControllerBase
{
    protected static Response<T> Done<T>(T data) => Response<T>.Ok(data);
    protected static async Task<Response<bool>> Done(Task task) { await task; return Response<bool>.Ok(true); }
}

public class AuthController(AuthService auth) : ApiController
{
    [HttpPost("register"), AllowAnonymous] public async Task<Response<TokenDto>> Register(RegisterDto dto) => Done(await auth.RegisterAsync(dto));
    [HttpPost("login"), AllowAnonymous] public async Task<Response<TokenDto>> Login(LoginDto dto) => Done(await auth.LoginAsync(dto));
    [HttpGet("me")] public async Task<Response<UserDto>> Me() => Done(await auth.MeAsync());
    [HttpPost("change-password")] public Task<Response<bool>> ChangePassword(ChangePasswordDto dto) => Done(auth.ChangePasswordAsync(dto));
}

[Authorize(Roles = Roles.Admin)]
public class UsersController(AuthService auth) : ApiController
{
    [HttpGet] public async Task<Response<PagedList<UserDto>>> List([FromQuery] PageQuery q) => Done(await auth.ListAsync(q));
    [HttpPut("{id:guid}/role")] public Task<Response<bool>> SetRole(Guid id, SetRoleDto dto) => Done(auth.SetRoleAsync(id, dto.Role));
}

/// <summary>Ёрӣ пеш аз сохтани лоиҳа</summary>
[AllowAnonymous, EnableRateLimiting("public")]
public class HelpersController : ApiController
{
    /// <summary>Матнро мефаҳмад: «6 сотих, ҳавз, 3 спални, 2 туалет»</summary>
    [HttpPost("understand")] public Response<ParsedWish> Understand(TextDto dto) => Done(HomeService.Understand(dto.Text));
    /// <summary>Аз рӯи оила маслиҳат медиҳад, ки чанд хона лозим аст</summary>
    [HttpPost("family-advice")] public Response<Advice> Family(FamilyDto dto) => Done(HomeService.Advise(dto));
}

public class HomesController(HomeService homes, PlanService plans, ChatService chat) : ApiController
{
    [HttpGet] public async Task<Response<PagedList<HomeDto>>> List([FromQuery] HomeQuery q) => Done(await homes.ListAsync(q));
    [HttpGet("{id:int}")] public async Task<Response<HomeDto>> Get(int id) => Done(await homes.GetAsync(id));
    [HttpPost] public async Task<Response<HomeDto>> Create(HomeSaveDto dto) => Done(await homes.CreateAsync(dto));
    [HttpPut("{id:int}")] public async Task<Response<HomeDto>> Update(int id, HomeSaveDto dto) => Done(await homes.UpdateAsync(id, dto));
    [HttpDelete("{id:int}")] public Task<Response<bool>> Delete(int id) => Done(homes.DeleteAsync(id));

    /// <summary>То 3 варианти гуногуни план месозад</summary>
    [HttpPost("{id:int}/plans")] public async Task<Response<List<VariantDto>>> Generate(int id) => Done(await plans.GenerateAsync(id));
    [HttpGet("{id:int}/plans")] public async Task<Response<List<VariantDto>>> Plans(int id) => Done(await plans.ListAsync(id));

    /// <summary>Рамзи пайванд барои оила: онҳо бе қайдгирӣ планҳоро мебинанд ва овоз медиҳанд</summary>
    [HttpPost("{id:int}/share")] public async Task<Response<string>> Share(int id) => Done(await homes.ShareAsync(id));
    [HttpDelete("{id:int}/share")] public Task<Response<bool>> StopSharing(int id) => Done(homes.StopSharingAsync(id));
    [HttpGet("{id:int}/votes")] public async Task<Response<List<VoteResultDto>>> Votes(int id) => Done(await homes.VotesAsync(id));

    [HttpGet("{id:int}/chat")] public async Task<Response<List<ChatMessageDto>>> History(int id) => Done(await chat.HistoryAsync(id));
    /// <summary>«диванро кабуд кун», «услуби миллӣ», «чанд сомонӣ мешавад?», «бекор кун»</summary>
    [HttpPost("{id:int}/chat"), EnableRateLimiting("chat")] public async Task<Response<ChatReplyDto>> Ask(int id, ChatAskDto dto, CancellationToken ct) => Done(await chat.AskAsync(id, dto.Text, ct));
}

public class PlansController(PlanService plans, DesignService design) : ApiController
{
    [HttpGet("{id:int}")] public async Task<Response<VariantDto>> Get(int id) => Done(await plans.GetAsync(id));
    [HttpPost("{id:int}/choose")] public Task<Response<bool>> Choose(int id) => Done(plans.ChooseAsync(id));
    /// <summary>Девори байни ду хонаро мекӯчонад</summary>
    [HttpPost("{id:int}/move-wall")] public async Task<Response<VariantDto>> MoveWall(int id, MoveWallDto dto) => Done(await plans.MoveWallAsync(id, dto));
    [HttpPut("{id:int}/spaces/{spaceId:int}/name")] public Task<Response<bool>> Rename(int id, int spaceId, RenameDto dto) => Done(plans.RenameAsync(id, spaceId, dto));
    [HttpPut("{id:int}/spaces/{spaceId:int}/finish")] public Task<Response<bool>> Finish(int id, int spaceId, FinishDto dto) => Done(design.FinishAsync(id, spaceId, dto));

    /// <summary>modern, classic, national ё scandi</summary>
    [HttpPost("{id:int}/theme/{code}")] public async Task<Response<VariantDto>> Theme(int id, string code) => Done(await design.ApplyThemeAsync(id, code));
    /// <summary>Мебелро худкор меҷойгирад</summary>
    [HttpPost("{id:int}/furnish")] public async Task<Response<VariantDto>> Furnish(int id) => Done(await design.FurnishAsync(id));
    /// <summary>Агар X ва Y набошанд, барнома худаш ҷой меёбад</summary>
    [HttpPost("{id:int}/furniture")] public async Task<Response<int>> Add(int id, PlaceDto dto) => Done(await design.AddAsync(id, dto));
    [HttpPut("{id:int}/furniture/{placedId:int}")] public Task<Response<bool>> Move(int id, int placedId, MoveDto dto) => Done(design.MoveAsync(id, placedId, dto));
    [HttpDelete("{id:int}/furniture/{placedId:int}")] public Task<Response<bool>> Remove(int id, int placedId) => Done(design.RemoveAsync(id, placedId));
    /// <summary>Нархи тахминӣ ва марҳилаҳои сохтмон</summary>
    [HttpGet("{id:int}/cost")] public async Task<Response<CostDto>> Cost(int id) => Done(await design.CostAsync(id));
}

public class CatalogController(CatalogService catalog) : ApiController
{
    [HttpGet("products")] public async Task<Response<PagedList<ProductDto>>> Products([FromQuery] ProductQuery q) => Done(await catalog.ProductsAsync(q));
    [HttpGet("materials")] public async Task<Response<List<MaterialDto>>> Materials() => Done(await catalog.MaterialsAsync());
    [HttpGet("themes")] public async Task<Response<List<ThemeDto>>> Themes() => Done(await catalog.ThemesAsync());
    [HttpPost("products"), Authorize(Roles = Roles.Admin)] public async Task<Response<int>> Create(ProductSaveDto dto) => Done(await catalog.SaveProductAsync(null, dto));
    [HttpPut("products/{id:int}"), Authorize(Roles = Roles.Admin)] public async Task<Response<int>> Update(int id, ProductSaveDto dto) => Done(await catalog.SaveProductAsync(id, dto));
    [HttpDelete("products/{id:int}"), Authorize(Roles = Roles.Admin)] public Task<Response<bool>> Delete(int id) => Done(catalog.DeleteProductAsync(id));
}

/// <summary>Бе қайдгирӣ, танҳо бо рамзи пайванд</summary>
[AllowAnonymous, EnableRateLimiting("public")]
public class SharedController(HomeService homes) : ApiController
{
    [HttpGet("{code}")] public async Task<Response<SharedHomeDto>> Get(string code) => Done(await homes.SharedAsync(code));
    [HttpPost("{code}/votes")] public Task<Response<bool>> Vote(string code, VoteDto dto) => Done(homes.VoteAsync(code, dto));
}
