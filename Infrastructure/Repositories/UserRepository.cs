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
                    orderby u.FullName, u.Id
                    select new User { Id = u.Id, FullName = u.FullName, Email = u.Email!, Role = r.Name! };

        var totalRecords = await users.CountAsync();
        var items = await users.Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync();
        return (items, totalRecords);
    }

    public async Task<string?> CreateAsync(User user, string password)
    {
        var appUser = new AppUser { Id = user.Id, FullName = user.FullName, UserName = user.Email, Email = user.Email };
        var result = await userManager.CreateAsync(appUser, password);
        if (!result.Succeeded) return Errors(result);
        await userManager.AddToRoleAsync(appUser, user.Role);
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

    private async Task<AppUser> FindAsync(Guid id) =>
        await userManager.FindByIdAsync(id.ToString()) ?? throw new InvalidOperationException("User not found");

    private async Task<User?> ToUserAsync(AppUser? user)
    {
        if (user is null) return null;
        var roles = await userManager.GetRolesAsync(user);
        return new User { Id = user.Id, FullName = user.FullName, Email = user.Email!, Role = roles.FirstOrDefault() ?? Roles.User };
    }

    private static string Errors(IdentityResult result) => result.Errors.Any(e => e.Code == "PasswordMismatch")
        ? "Пароли кӯҳна нодуруст аст"
        : string.Join("; ", result.Errors.Select(e => e.Description));
}
