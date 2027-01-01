using Domain.Filters;
using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class UserRepository(UserManager<AppUser> userManager, ApplicationDbContext context) : IUserRepository
{
    public async Task<User?> GetByEmailAsync(string email) => await ToUserAsync(await userManager.FindByNameAsync(email));

    public async Task<User?> GetByIdAsync(Guid id) => await ToUserAsync(await userManager.FindByIdAsync(id.ToString()));

    public async Task<(List<User> Items, int TotalRecords)> GetUsersAsync(UserFilter filter)
    {
        var users = from u in context.Users.AsNoTracking()
                    join ur in context.UserRoles on u.Id equals ur.UserId
                    join r in context.Roles on ur.RoleId equals r.Id
                    select new { u.Id, u.FullName, u.Email, Role = r.Name, u.LockoutEnd };

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().ToLower();
            users = users.Where(u => u.FullName.ToLower().Contains(search) || u.Email!.ToLower().Contains(search));
        }

        var totalRecords = await users.CountAsync();
        var rows = await users.OrderBy(u => u.FullName).ThenBy(u => u.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync();
        var items = rows.Select(u => new User { Id = u.Id, FullName = u.FullName, Email = u.Email!, Role = u.Role!, IsBlocked = IsBlocked(u.LockoutEnd) }).ToList();
        return (items, totalRecords);
    }

    public async Task<string?> CreateAsync(User user, string password)
    {
        var appUser = new AppUser { Id = user.Id, FullName = user.FullName, UserName = user.Email, Email = user.Email };
        var result = await userManager.CreateAsync(appUser, password);
        if (!result.Succeeded) return Errors(result);
        await userManager.AddToRoleAsync(appUser, user.Role);
        user.Stamp = appUser.SecurityStamp ?? "";
        return null;
    }

    public async Task<bool> IsLockedOutAsync(Guid id) => await userManager.IsLockedOutAsync(await FindAsync(id));

    public async Task<bool> CheckPasswordAsync(Guid id, string password)
    {
        var user = await FindAsync(id);
        if (!await userManager.CheckPasswordAsync(user, password))
        {
            await userManager.AccessFailedAsync(user);
            return false;
        }

        await userManager.ResetAccessFailedCountAsync(user);
        return true;
    }

    public async Task<string?> ChangePasswordAsync(Guid id, string oldPassword, string newPassword)
    {
        var result = await userManager.ChangePasswordAsync(await FindAsync(id), oldPassword, newPassword);
        return result.Succeeded ? null : Errors(result);
    }

    public async Task SetRoleAsync(Guid id, string role)
    {
        var user = await FindAsync(id);
        await userManager.RemoveFromRolesAsync(user, await userManager.GetRolesAsync(user));
        await userManager.AddToRoleAsync(user, role);
    }

    // Проекты пользователя удаляются вместе с ним (каскадом в базе)
    public async Task DeleteAsync(Guid id) => await userManager.DeleteAsync(await FindAsync(id));

    public async Task SetPasswordAsync(Guid id, string password)
    {
        var user = await FindAsync(id);
        user.PasswordHash = userManager.PasswordHasher.HashPassword(user, password);
        await userManager.UpdateSecurityStampAsync(user);
    }

    public async Task SetBlockedAsync(Guid id, bool blocked)
    {
        var user = await FindAsync(id);
        await userManager.SetLockoutEnabledAsync(user, true);
        await userManager.SetLockoutEndDateAsync(user, blocked ? DateTimeOffset.MaxValue : null);
    }

    public async Task<(int Users, int Homes, int Blocked)> GetStatsAsync()
    {
        var far = DateTimeOffset.UtcNow.AddYears(1);
        return (await context.Users.CountAsync(), await context.Homes.CountAsync(), await context.Users.CountAsync(u => u.LockoutEnd > far));
    }

    // Блокировка админом бессрочная, а после многих неверных паролей - только на 10 минут
    private static bool IsBlocked(DateTimeOffset? end) => end > DateTimeOffset.UtcNow.AddYears(1);

    private async Task<AppUser> FindAsync(Guid id) =>
        await userManager.FindByIdAsync(id.ToString()) ?? throw new InvalidOperationException("Пользователь не найден");

    private async Task<User?> ToUserAsync(AppUser? user)
    {
        if (user is null) return null;
        var roles = await userManager.GetRolesAsync(user);
        return new User { Id = user.Id, FullName = user.FullName, Email = user.Email!, Role = roles.FirstOrDefault() ?? Roles.User, IsBlocked = IsBlocked(user.LockoutEnd), Stamp = user.SecurityStamp ?? "" };
    }

    private static string Errors(IdentityResult result) => result.Errors.Any(e => e.Code == "PasswordMismatch")
        ? "Старый пароль неверный"
        : "Не удалось сохранить. Проверьте эл. почту и пароль";
}
