using Microsoft.AspNetCore.Identity;

namespace Infrastructure.Data;

public class AppUser : IdentityUser<Guid>
{
    public required string FullName { get; set; }
}
