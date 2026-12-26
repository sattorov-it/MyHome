namespace Application.DTOs;

public class LoginResponse
{
    public string Token { get; set; } = null!;
    public DateTime ExpiresAt { get; set; }
    public GetUserDto User { get; set; } = null!;
}
