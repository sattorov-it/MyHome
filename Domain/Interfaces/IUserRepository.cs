using Domain.Filters;
using Domain.Models;

namespace Domain.Interfaces;

/// <summary>Результат действия: если есть ошибка, Error не пустой.</summary>
public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByIdAsync(Guid id);
    Task<(List<User> Items, int TotalRecords)> GetUsersAsync(UserFilter filter);
    Task<string?> CreateAsync(User user, string password);
    Task<bool> IsLockedOutAsync(Guid id);
    Task<bool> CheckPasswordAsync(Guid id, string password);
    Task<string?> ChangePasswordAsync(Guid id, string oldPassword, string newPassword);
    Task SetRoleAsync(Guid id, string role);
    Task DeleteAsync(Guid id);
    Task SetPasswordAsync(Guid id, string password);
    Task SetBlockedAsync(Guid id, bool blocked);
    Task<(int Users, int Homes, int Blocked)> GetStatsAsync();
}
