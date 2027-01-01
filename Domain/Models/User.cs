namespace Domain.Models;

public class User
{
    public Guid Id { get; set; }
    public string FullName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Role { get; set; } = Roles.User;
    public bool IsBlocked { get; set; }
    // меняется при смене пароля, тогда старый вход больше не работает
    public string Stamp { get; set; } = "";
}
