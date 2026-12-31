using Application.Interfaces;
using Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddMemoryCache();

        services.AddScoped<PlanHistory>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IHomeService, HomeService>();
        services.AddScoped<IPlanService, PlanService>();
        services.AddScoped<IDesignService, DesignService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<IMaterialService, MaterialService>();
        services.AddScoped<IThemeService, ThemeService>();
        services.AddScoped<IChatService, ChatService>();
        services.AddScoped<IBuildPriceService, BuildPriceService>();
        services.AddScoped<IVoiceService, VoiceService>();

        return services;
    }
}
