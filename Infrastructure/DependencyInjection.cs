using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Application.Interfaces;
using Domain.Interfaces;
using Infrastructure.Ai;
using Infrastructure.Data;
using Infrastructure.Repositories;
using Infrastructure.TokenService;

namespace Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection s, IConfiguration config, bool development)
    {
        s.AddDbContext<ApplicationDbContext>(o => o.UseNpgsql(config.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection не задана"), n => n.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery)));

        s.AddScoped<IUserRepository, UserRepository>();
        s.AddScoped<IHomeRepository, HomeRepository>();
        s.AddScoped<IVariantRepository, VariantRepository>();
        s.AddScoped<IProductRepository, ProductRepository>();
        s.AddScoped<IMaterialRepository, MaterialRepository>();
        s.AddScoped<IThemeRepository, ThemeRepository>();
        s.AddScoped<IChatMessageRepository, ChatMessageRepository>();
        s.AddScoped<IBuildPriceRepository, BuildPriceRepository>();

        s.AddIdentityCore<AppUser>(o =>
        {
            o.Password.RequiredLength = 6;
            o.Password.RequireDigit = o.Password.RequireLowercase = o.Password.RequireUppercase = o.Password.RequireNonAlphanumeric = false;
            o.Lockout.MaxFailedAccessAttempts = 100;
            o.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(10);
            o.User.RequireUniqueEmail = true;
        }).AddRoles<IdentityRole<Guid>>().AddEntityFrameworkStores<ApplicationDbContext>();

        var jwt = config.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
        if (jwt.Key.Length < 32)
        {
            if (!development) throw new InvalidOperationException("Jwt:Key должен быть не короче 32 символов");
            // В Development временный ключ: после перезапуска все входят заново
            jwt.Key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        }
        s.AddSingleton(jwt);
        s.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
        {
            o.TokenValidationParameters = new TokenValidationParameters
            {
                ValidIssuer = jwt.Issuer, ValidAudience = jwt.Audience, IssuerSigningKey = jwt.SecurityKey, ClockSkew = TimeSpan.FromMinutes(1)
            };
            // Удалённый или заблокированный пользователь не может работать со старым входом
            o.Events = new JwtBearerEvents
            {
                OnTokenValidated = async c =>
                {
                    var users = c.HttpContext.RequestServices.GetRequiredService<IUserRepository>();
                    var user = await users.GetByIdAsync(Guid.Parse(c.Principal!.FindFirstValue(ClaimTypes.NameIdentifier)!));
                    // роль или пароль изменили - тоже нужно войти заново
                    if (user is null || user.IsBlocked || user.Role != c.Principal!.FindFirstValue(ClaimTypes.Role) || user.Stamp != c.Principal!.FindFirstValue("stamp")) c.Fail("Вход закрыт");
                }
            };
        });
        s.AddAuthorization();

        s.AddScoped<IJwtTokenService, JwtTokenService>();

        var gemini = config.GetSection("Gemini").Get<GeminiOptions>() ?? new GeminiOptions();
        s.AddSingleton(gemini);
        s.AddHttpClient<IAiClient, GeminiClient>(h => { h.BaseAddress = new Uri(gemini.BaseUrl); h.Timeout = TimeSpan.FromSeconds(25); });
        return s;
    }
}
