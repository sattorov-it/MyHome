using Microsoft.Extensions.DependencyInjection;
using MyHome.Application.Chat;
using MyHome.Application.Design;
using MyHome.Application.Homes;
using MyHome.Application.Plans;

namespace MyHome.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection s) => s.AddMemoryCache()
        .AddScoped<HomeService>().AddScoped<PlanService>().AddScoped<DesignService>().AddScoped<CatalogService>().AddScoped<ChatService>();
}
