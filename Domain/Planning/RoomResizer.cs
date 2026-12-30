using Domain.Models;

namespace Domain.Planning;

/// <summary>Меняет площадь комнаты: двигает стены внутри одного ряда. Глубина ряда и размер дома не меняются.</summary>
public static class RoomResizer
{
    /// <param name="row">Комнаты одного ряда слева направо.</param>
    /// <returns>Новые ширины комнат (null, если так нельзя) и возможные границы площади.</returns>
    public static (double[]? Widths, double MinArea, double MaxArea) Resize(IReadOnlyList<(RoomKind Kind, double Width)> row, int index, double depth, double area)
    {
        var min = row.Select(r => { var rule = RoomRules.All[r.Kind]; return Math.Min(r.Width, Math.Max(Math.Max(rule.MinWidth, rule.MinArea / depth), depth / rule.MaxAspect)); }).ToArray();
        var max = row.Select(r => Math.Max(r.Width, depth * RoomRules.All[r.Kind].MaxAspect)).ToArray();
        var others = Enumerable.Range(0, row.Count).Where(i => i != index).ToList();
        var width = row[index].Width;

        var low = Math.Max(min[index], width - others.Sum(i => max[i] - row[i].Width));
        var high = Math.Min(max[index], width + others.Sum(i => row[i].Width - min[i]));
        double minArea = Math.Ceiling(low * depth * 10) / 10, maxArea = Math.Floor(high * depth * 10) / 10;
        var wanted = area / depth;
        if (wanted < low - .02 || wanted > high + .02) return (null, minArea, maxArea);
        wanted = Math.Round(Math.Clamp(wanted, low, high), 2);

        // соседи отдают (или получают) место пропорционально тому, сколько они могут
        var delta = wanted - width;
        var slack = others.ToDictionary(i => i, i => delta > 0 ? row[i].Width - min[i] : max[i] - row[i].Width);
        var total = slack.Values.Sum();
        var result = row.Select(r => r.Width).ToArray();
        result[index] = wanted;
        foreach (var i in others) result[i] = Math.Round(row[i].Width - (total > 0 ? delta * slack[i] / total : 0), 2);
        if (others.Count > 0)
        {
            var big = others.MaxBy(i => result[i]);
            result[big] = Math.Round(result[big] + row.Sum(r => r.Width) - result.Sum(), 2);
        }
        return (result, minArea, maxArea);
    }
}
