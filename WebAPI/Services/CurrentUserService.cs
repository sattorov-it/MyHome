using System.Security.Claims;
using Application.Interfaces;

namespace WebAPI.Services;

public class CurrentUserService(IHttpContextAccessor accessor) : ICurrentUserService
{
    public Guid UserId => Guid.TryParse(accessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;

    public string Ip => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString() ?? "-";
}
