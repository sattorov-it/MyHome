using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace Infrastructure.TokenService;

public class JwtOptions
{
    public string Key { get; set; } = "";
    public string Issuer { get; set; } = "myhome";
    public string Audience { get; set; } = "myhome";
    public int Hours { get; set; } = 12;
    public SymmetricSecurityKey SecurityKey => new(Encoding.UTF8.GetBytes(Key));
}
