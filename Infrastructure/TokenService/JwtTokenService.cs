using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Application.Interfaces;
using Domain.Models;
using Microsoft.IdentityModel.Tokens;

namespace Infrastructure.TokenService;

public class JwtTokenService(JwtOptions jwt) : IJwtTokenService
{
    public (string Token, DateTime ExpiresAt) CreateToken(User user)
    {
        var expires = DateTime.UtcNow.AddHours(jwt.Hours);
        var token = new JwtSecurityToken(jwt.Issuer, jwt.Audience,
            [new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()), new Claim(ClaimTypes.Name, user.FullName), new Claim(ClaimTypes.Role, user.Role), new Claim("stamp", user.Stamp)],
            expires: expires, signingCredentials: new SigningCredentials(jwt.SecurityKey, SecurityAlgorithms.HmacSha256));
        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}
