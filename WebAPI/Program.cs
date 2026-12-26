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

builder.Services.AddApplication().AddInfrastructure(builder.Configuration, dev);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddScoped<DataSeeder>();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddControllers(o => o.Filters.Add<ApiStatusCodeFilter>())
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = c => new BadRequestObjectResult(new ApiResponse<string>(HttpStatusCode.BadRequest,
        "Маълумот нодуруст аст: " + string.Join("; ", c.ModelState.SelectMany(m => m.Value!.Errors.Select(e => $"{m.Key}: {e.ErrorMessage}"))))));
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? []).AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.SwaggerDoc("v1", new OpenApiInfo { Title = "MyHome API", Version = "v1", Description = "Замин ё квартираро ба хонаҳо тақсим мекунад, дизайн ва мебел мегузорад" });
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT", Description = "Токенро аз /auth/login гиред ва инҷо часпонед" });
    o.AddSecurityRequirement(doc => new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", doc)] = [] });
});

// Чат ва овоздиҳӣ: як кас дар як дақиқа зиёд фиристода наметавонад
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
    var text = r.StatusCode switch { 401 => "Аввал ба ҳисоб дароед", 403 => "Ба ин кор ҳуқуқ надоред", 404 => "Чунин суроға нест", 429 => "Дархост зиёд аст, як дақиқа сабр кунед", _ => "Хато" };
    await r.WriteAsJsonAsync(new ApiResponse<string>((HttpStatusCode)r.StatusCode, text));
});
app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();
app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
app.MapGet("/health", async (ApplicationDbContext db) => await db.Database.CanConnectAsync() ? Results.Ok("Healthy") : Results.StatusCode(503)).ExcludeFromDescription();

using (var scope = app.Services.CreateScope())
    await scope.ServiceProvider.GetRequiredService<DataSeeder>().RunAsync(demo: dev);

app.Run();
