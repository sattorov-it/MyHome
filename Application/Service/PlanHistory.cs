using System.Text.Json;
using Application.Exceptions;
using Domain.Interfaces;
using Domain.Models;
using Microsoft.Extensions.Caching.Memory;

namespace Application.Services;

/// <summary>
/// Кнопка «Отменить»: перед каждым изменением запоминаем план (оба этажа).
/// История лежит в памяти сервера и после его перезапуска очищается.
/// </summary>
public class PlanHistory(IMemoryCache cache, IVariantRepository variantRepository, IProductRepository productRepository,
    IMaterialRepository materialRepository, IThemeRepository themeRepository)
{
    private const int MaxSteps = 30;

    private sealed record FloorState(int Id, int? ThemeId, double Width, double Depth, double HouseX, double HouseY, double PlotWidth, double PlotDepth,
        List<SpaceState> Spaces, List<OpeningState> Openings, List<OutdoorState> Outdoor);
    private sealed record SpaceState(int Id, string Name, double X, double Y, double Width, double Depth, int? FloorId, int? WallId, string WallColor, List<ItemState> Items);
    private sealed record ItemState(int ProductId, double X, double Y, int Rotation, string Color);
    private sealed record OpeningState(OpeningKind Kind, double X, double Y, double Length, bool Horizontal);
    private sealed record OutdoorState(OutdoorKind Kind, double X, double Y, double Width, double Depth);

    public async Task RememberAsync(Variant v)
    {
        var floors = (await variantRepository.GetByHomeAsync(v.HomeId)).Where(x => x.Number == v.Number).ToList();
        Push(floors, Capture(floors));
    }

    public static string Capture(List<Variant> floors) => JsonSerializer.Serialize(floors.OrderBy(f => f.Floor).Select(f => new FloorState(
        f.Id, f.Theme?.Id ?? f.ThemeId, f.Width, f.Depth, f.HouseX, f.HouseY, f.PlotWidth, f.PlotDepth,
        f.Spaces.OrderBy(s => s.Id).Select(s => new SpaceState(s.Id, s.Name, s.X, s.Y, s.Width, s.Depth, s.Floor?.Id, s.Wall?.Id, s.WallColor,
            s.Products.Select(p => new ItemState(p.Product.Id, p.X, p.Y, p.Rotation, p.Color))
                .OrderBy(i => i.ProductId).ThenBy(i => i.X).ThenBy(i => i.Y).ToList())).ToList(),
        f.Openings.Select(o => new OpeningState(o.Kind, o.X, o.Y, o.Length, o.Horizontal)).OrderBy(o => o.X).ThenBy(o => o.Y).ToList(),
        f.Outdoor.Select(o => new OutdoorState(o.Kind, o.X, o.Y, o.Width, o.Depth)).OrderBy(o => o.Kind).ToList())).ToList());

    public void Push(List<Variant> floors, string state)
    {
        var steps = Steps(floors);
        if (steps.LastOrDefault() == state) return;
        steps.Add(state);
        if (steps.Count > MaxSteps) steps.RemoveAt(0);
    }

    /// <summary>Возвращает план, каким он был до последнего изменения.</summary>
    public async Task UndoAsync(List<Variant> floors)
    {
        var steps = Steps(floors);
        var now = Capture(floors);
        // неудачные действия ничего не меняли, их пропускаем
        while (steps.Count > 0 && steps[^1] == now) steps.RemoveAt(steps.Count - 1);
        if (steps.Count == 0) throw AppException.Bad("Отменять нечего");

        var states = JsonSerializer.Deserialize<List<FloorState>>(steps[^1])!;
        var spaceIds = floors.SelectMany(f => f.Spaces).Select(s => s.Id).ToHashSet();
        var products = (await productRepository.GetAllAsync()).ToDictionary(p => p.Id);
        // если этажи построены заново или мебели больше нет в каталоге, вернуть нельзя
        if (states.Count != floors.Count || !spaceIds.SetEquals(states.SelectMany(f => f.Spaces).Select(s => s.Id))
            || states.SelectMany(f => f.Spaces).SelectMany(s => s.Items).Any(i => !products.ContainsKey(i.ProductId)))
        {
            steps.Clear();
            throw AppException.Bad("План с тех пор изменился, отменить нельзя");
        }
        steps.RemoveAt(steps.Count - 1);

        var materials = (await materialRepository.GetAllAsync()).ToDictionary(m => m.Id);
        foreach (var state in states)
        {
            var v = floors.First(f => f.Id == state.Id);
            v.Theme = state.ThemeId is { } t ? await themeRepository.GetThemeAsync(t) : null;
            v.ThemeId = v.Theme?.Id;
            (v.Width, v.Depth, v.HouseX, v.HouseY) = (state.Width, state.Depth, state.HouseX, state.HouseY);
            (v.PlotWidth, v.PlotDepth) = (state.PlotWidth, state.PlotDepth);
            foreach (var old in state.Spaces)
            {
                var s = v.Spaces.First(x => x.Id == old.Id);
                (s.Name, s.X, s.Y, s.Width, s.Depth, s.WallColor) = (old.Name, old.X, old.Y, old.Width, old.Depth, old.WallColor);
                s.Floor = old.FloorId is { } f ? materials.GetValueOrDefault(f) : null;
                s.Wall = old.WallId is { } w ? materials.GetValueOrDefault(w) : null;
                (s.FloorId, s.WallId) = (s.Floor?.Id, s.Wall?.Id);
                s.Products.Clear();
                s.Products.AddRange(old.Items.Select(i => new PlacedProduct { Product = products[i.ProductId], X = i.X, Y = i.Y, Rotation = i.Rotation, Color = i.Color }));
            }
            v.Openings.Clear();
            v.Openings.AddRange(state.Openings.Select(o => new Opening { Kind = o.Kind, X = o.X, Y = o.Y, Length = o.Length, Horizontal = o.Horizontal }));
            v.Outdoor.Clear();
            v.Outdoor.AddRange(state.Outdoor.Select(o => new OutdoorItem { Kind = o.Kind, X = o.X, Y = o.Y, Width = o.Width, Depth = o.Depth }));
        }
        await variantRepository.SaveChangesAsync();
    }

    private List<string> Steps(List<Variant> floors) => cache.GetOrCreate($"history:{floors[0].HomeId}:{floors[0].Number}", e =>
    {
        e.SlidingExpiration = TimeSpan.FromHours(2);
        return new List<string>();
    })!;
}
