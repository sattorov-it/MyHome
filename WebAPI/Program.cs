using System.Net;
using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;
using Application;
using Application.Interfaces;
using Application.Responses;
using Infrastructure;
using Infrastructure.Data;
using WebAPI.Data;
using WebAPI.Filters;
using WebAPI.Middlewares;
using WebAPI.Services;

var builder = WebApplication.CreateBuilder(args);
var dev = builder.Environment.IsDevelopment();

// Railway сам говорит, на каком порту слушать
var port = Environment.GetEnvironmentVariable("PORT");
if (port is not null) builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddApplication().AddInfrastructure(builder.Configuration, dev);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddScoped<DataSeeder>();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddControllers(o => o.Filters.Add<ApiStatusCodeFilter>())
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = c => new BadRequestObjectResult(new ApiResponse<string>(HttpStatusCode.BadRequest,
        "Неверные данные. Проверьте заполнение полей")));
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? []).AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.SwaggerDoc("v1", new OpenApiInfo { Title = "MyHome API", Version = "v1", Description = "Делит участок или квартиру на комнаты, делает дизайн и расставляет мебель" });
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT", Description = "Получите токен в /auth/login и вставьте сюда" });
    o.AddSecurityRequirement(doc => new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", doc)] = [] });
});

// Чат и голосование: один человек не может отправлять слишком часто
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("chat", c => RateLimitPartition.GetFixedWindowLimiter(c.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "-", _ => new() { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
    o.AddPolicy("public", c => RateLimitPartition.GetFixedWindowLimiter(c.Connection.RemoteIpAddress?.ToString() ?? "-", _ => new() { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages(async c =>
{
    var r = c.HttpContext.Response;
    var text = r.StatusCode switch { 401 => "Сначала войдите в аккаунт", 403 => "У вас нет прав на это действие", 404 => "Такого адреса нет", 429 => "Слишком много запросов, подождите минуту", _ => "Ошибка" };
    await r.WriteAsJsonAsync(new ApiResponse<string>((HttpStatusCode)r.StatusCode, text));
});
app.UseSwagger();
app.UseSwaggerUI();
// Собранный фронт лежит в wwwroot (так делает Dockerfile)
var hasFront = File.Exists(Path.Combine(app.Environment.ContentRootPath, "wwwroot", "index.html"));
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();
if (hasFront)
{
    app.Map("/api/{**rest}", () => Results.NotFound()).ExcludeFromDescription();
    app.MapFallbackToFile("index.html"); // адреса страниц вроде /projects открывает фронт
}
else app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
app.MapGet("/health", async (ApplicationDbContext db) => await db.Database.CanConnectAsync() ? Results.Ok("Healthy") : Results.StatusCode(503)).ExcludeFromDescription();

using (var scope = app.Services.CreateScope())
    await scope.ServiceProvider.GetRequiredService<DataSeeder>().RunAsync(demo: dev);

app.Run();
