using System.ComponentModel.DataAnnotations;
using Domain.Models;

namespace Application.DTOs;

public class BuildPriceDto
{
    public BudgetLevel Level { get; set; }

    [Range(100, 100000, ErrorMessage = "Цена должна быть от 100 до 100000 сомони")]
    public decimal Price { get; set; }
}
