namespace Domain.Models;

public class User
{
    public Guid Id { get; set; }
    public string FullName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Role { get; set; } = Roles.User;
    public bool IsBlocked { get; set; }
}
