namespace Domain.Models;

/// <summary>Цена строительства за 1 м², сомони. Меняет администратор.</summary>
public class BuildPrice : Entity
{
    public BudgetLevel Level { get; set; }
    public decimal Price { get; set; }

    // Пока администратор ничего не менял. Цифры для примера, не официальные
    public static readonly IReadOnlyDictionary<BudgetLevel, decimal> Defaults = new Dictionary<BudgetLevel, decimal>
    {
        [BudgetLevel.Economy] = 1800, [BudgetLevel.Standard] = 2700, [BudgetLevel.Premium] = 4300
    };
}
