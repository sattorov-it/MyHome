using Domain.Models;

namespace Domain.Filters;

public class HomeFilter : PageFilter
{
    public string? Search { get; set; }
    public HomeKind? Kind { get; set; }
}
