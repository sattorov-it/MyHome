using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MyHome.Application.Common;
using MyHome.Domain.Model;
using MyHome.Infrastructure.Data;

namespace MyHome.Infrastructure.Identity;

public record RegisterDto([Required, StringLength(80, MinimumLength = 2)] string FullName, [Required, EmailAddress, StringLength(120)] string Email, [Required, StringLength(64, MinimumLength = 6)] string Password);
public record LoginDto([Required] string Email, [Required] string Password);
public record ChangePasswordDto([Required] string OldPassword, [Required, StringLength(64, MinimumLength = 6)] string NewPassword);
public record SetRoleDto([Required] string Role);
public record UserDto(Guid Id, string FullName, string Email, string Role);
public record TokenDto(string Token, DateTime ExpiresAt, UserDto User);

public class AppUser : IdentityUser<Guid>
{
    public required string FullName { get; set; }
}

public class JwtOptions
{
    public string Key { get; set; } = "";
    public string Issuer { get; set; } = "myhome";
    public string Audience { get; set; } = "myhome";
    public int Hours { get; set; } = 12;
    public SymmetricSecurityKey SecurityKey => new(Encoding.UTF8.GetBytes(Key));
}

public class CurrentUser(IHttpContextAccessor http) : ICurrentUser
{
    private ClaimsPrincipal? User => http.HttpContext?.User;
    public Guid Id => Guid.TryParse(User?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;
    public bool IsAdmin => User?.IsInRole(Roles.Admin) == true;
}

public class AuthService(UserManager<AppUser> users, AppDbContext db, JwtOptions jwt, ICurrentUser me)
{
    public async Task<TokenDto> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (await users.FindByNameAsync(email) is not null) throw AppException.Conflict("Ин email аллакай қайд шудааст");
        var u = new AppUser { Id = Guid.NewGuid(), FullName = dto.FullName.Trim(), UserName = email, Email = email };
        Ensure(await users.CreateAsync(u, dto.Password));
        await users.AddToRoleAsync(u, Roles.User); // нақши дигарро танҳо админ медиҳад
        return await TokenAsync(u);
    }

    public async Task<TokenDto> LoginAsync(LoginDto dto)
    {
        var u = await users.FindByNameAsync(dto.Email.Trim().ToLowerInvariant());
        var wrong = new AppException(HttpStatusCode.Unauthorized, "Email ё парол нодуруст аст");
        if (u is null) throw wrong;
        if (await users.IsLockedOutAsync(u)) throw new AppException(HttpStatusCode.TooManyRequests, "Кӯшиши зиёд. Баъди 10 дақиқа такрор кунед");
        if (!await users.CheckPasswordAsync(u, dto.Password)) { await users.AccessFailedAsync(u); throw wrong; }
        await users.ResetAccessFailedCountAsync(u);
        return await TokenAsync(u);
    }

    public async Task<UserDto> MeAsync() => await ToDto(await Current());
    public async Task ChangePasswordAsync(ChangePasswordDto dto) => Ensure(await users.ChangePasswordAsync(await Current(), dto.OldPassword, dto.NewPassword));

    public async Task<PagedList<UserDto>> ListAsync(PageQuery q)
    {
        var query = from u in db.Users.AsNoTracking()
                    join ur in db.UserRoles on u.Id equals ur.UserId
                    join r in db.Roles on ur.RoleId equals r.Id
                    orderby u.FullName, u.Id
                    select new UserDto(u.Id, u.FullName, u.Email!, r.Name!);
        return await query.ToPagedAsync(q);
    }

    public async Task SetRoleAsync(Guid id, string role)
    {
        if (!Roles.All.Contains(role)) throw AppException.Bad("Чунин нақш нест: " + role);
        if (id == me.Id) throw AppException.Bad("Нақши худро иваз карда наметавонед");
        var u = await users.FindByIdAsync(id.ToString()) ?? throw AppException.NotFound("Одам");
        await users.RemoveFromRolesAsync(u, await users.GetRolesAsync(u));
        await users.AddToRoleAsync(u, role);
    }

    private async Task<AppUser> Current() => await users.FindByIdAsync(me.Id.ToString()) ?? throw AppException.NotFound("Одам");
    private async Task<UserDto> ToDto(AppUser u) => new(u.Id, u.FullName, u.Email!, (await users.GetRolesAsync(u)).FirstOrDefault() ?? Roles.User);

    private async Task<TokenDto> TokenAsync(AppUser u)
    {
        var dto = await ToDto(u);
        var expires = DateTime.UtcNow.AddHours(jwt.Hours);
        var token = new JwtSecurityToken(jwt.Issuer, jwt.Audience,
            [new Claim(ClaimTypes.NameIdentifier, u.Id.ToString()), new Claim(ClaimTypes.Name, u.FullName), new Claim(ClaimTypes.Role, dto.Role)],
            expires: expires, signingCredentials: new SigningCredentials(jwt.SecurityKey, SecurityAlgorithms.HmacSha256));
        return new TokenDto(new JwtSecurityTokenHandler().WriteToken(token), expires, dto);
    }

    private static void Ensure(IdentityResult r)
    {
        if (!r.Succeeded) throw AppException.Bad(r.Errors.Any(e => e.Code == "PasswordMismatch") ? "Пароли кӯҳна нодуруст аст" : string.Join("; ", r.Errors.Select(e => e.Description)));
    }
}
