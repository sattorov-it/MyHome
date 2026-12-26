using Domain.Models;

namespace Domain.Filters;

public class ProductFilter : PageFilter
{
    public ProductKind? Kind { get; set; }
    public BudgetLevel? Level { get; set; }
    public decimal? MaxPrice { get; set; }
}
