using Microsoft.Extensions.DependencyInjection;
using Application.Chat;
using Application.Design;
using Application.Homes;
using Application.Plans;

namespace Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection s) => s.AddMemoryCache()
        .AddScoped<HomeService>().AddScoped<PlanService>().AddScoped<DesignService>().AddScoped<CatalogService>().AddScoped<ChatService>();
}
