using System.Globalization;
using System.Text.RegularExpressions;
using Domain.Models;

namespace Domain.Language;

public record ParsedWish(HomeKind? Kind, double? AreaM2, Dictionary<RoomKind, int> Rooms, bool Pool, bool Garage, bool Terrace);

/// <summary>Слова, которые понимает программа.</summary>
public static partial class Words
{
    public static readonly (RoomKind Kind, string Pattern)[] Rooms =
    [
        (RoomKind.Kids, @"детск\w*|хона(и|ҳои)? (кӯдак|бачаг|бачаҳо)\w*"),
        (RoomKind.Bedroom, @"спал\w*|хона(и|ҳои)? хоб\w*|хобгоҳ\w*"),
        (RoomKind.Guest, @"гостев\w*|меҳмонхона\w*"),
        (RoomKind.Bathroom, @"туалет\w*|сануз\w*|ванн\w*|душ\w*|ҳаммом\w*|ҳоҷатхона\w*"),
        (RoomKind.Kitchen, @"кухн\w*|ошхона\w*"),
        (RoomKind.Office, @"кабинет\w*|хонаи кор\w*|утоқи кор\w*"),
        (RoomKind.Storage, @"кладов\w*|анбор\w*"),
        (RoomKind.Hall, @"прихож\w*|даҳлез\w*"),
        (RoomKind.Living, @"зал\w*|гостин\w*")
    ];
    public const string Pool = @"бассейн\w*|ҳавз\w*";
    public const string Garage = @"гараж\w*";
    public const string Terrace = @"террас\w*|веранд\w*|айвон\w*";

    public static string Normalize(string s) => Spaces().Replace(s.ToLowerInvariant().Replace('ё', 'е').Replace('ӣ', 'и').Replace('’', '\''), " ").Trim();
    public static bool Has(string text, string pattern) => Regex.IsMatch(text, @"(?<!\w)(" + pattern + @")(?!\w)");
    [GeneratedRegex(@"\s+")] private static partial Regex Spaces();
}

public static partial class WishParser
{
    private static readonly Dictionary<string, int> Numbers = new()
    {
        ["один"] = 1, ["одна"] = 1, ["два"] = 2, ["две"] = 2, ["три"] = 3, ["четыре"] = 4, ["пять"] = 5, ["шесть"] = 6,
        ["як"] = 1, ["ду"] = 2, ["се"] = 3, ["чор"] = 4, ["панҷ"] = 5, ["шаш"] = 6
    };

    public static ParsedWish Parse(string input)
    {
        var s = Words.Normalize(input);
        // «один», «два», «три» → 1, 2, 3
        s = Word().Replace(s, m => Numbers.TryGetValue(m.Value, out var n) ? n.ToString() : m.Value);

        HomeKind? kind = Words.Has(s, @"квартир\w*") ? HomeKind.Apartment : null;
        double? area = null;
        if (Sotikh().Match(s) is { Success: true } a) { area = Number(a) * 100; kind ??= HomeKind.Land; }
        else if (Hectare().Match(s) is { Success: true } h) { area = Number(h) * 10000; kind ??= HomeKind.Land; }
        // «25 на 40» — ширина и длина участка в метрах
        else if (Size().Match(s) is { Success: true } z) { area = Number(z) * double.Parse(z.Groups[2].Value.Replace(',', '.'), CultureInfo.InvariantCulture); kind ??= HomeKind.Land; }
        else if (Square().Match(s) is { Success: true } m) { area = Number(m); kind ??= Words.Has(s, @"участ\w*|двор\w*|замин\w*|ҳавли\w*") ? HomeKind.Land : HomeKind.Apartment; }
        kind ??= Words.Has(s, @"участ\w*|двор\w*|замин\w*|ҳавли\w*") ? HomeKind.Land : null;

        var rooms = new Dictionary<RoomKind, int>();
        var rest = s;
        foreach (var (room, pattern) in Words.Rooms)
            rest = Regex.Replace(rest, @"(?<!\w)(?:(?<n>\d{1,2})\s*(?:-?\s*(?:та|то|адад|х|шт)\s+)?)?(?:" + pattern + @")(?!\w)", m =>
            {
                rooms[room] = Math.Min(20, rooms.GetValueOrDefault(room) + (m.Groups["n"].Success ? int.Parse(m.Groups["n"].Value) : 1));
                return " ";
            });
        return new ParsedWish(kind, area, rooms.Where(r => r.Value > 0).ToDictionary(), Words.Has(s, Words.Pool), Words.Has(s, Words.Garage), Words.Has(s, Words.Terrace));
    }

    private static double Number(Match m) => double.Parse(m.Groups[1].Value.Replace(',', '.'), CultureInfo.InvariantCulture);
    private const string Num = @"(\d+(?:[.,]\d+)?)\s*";
    [GeneratedRegex(@"\w+")] private static partial Regex Word();
    [GeneratedRegex(Num + @"(?:метр\w*\s*)?(?:на|ба|х|x|×|\*)\s*(\d+(?:[.,]\d+)?)")] private static partial Regex Size();
    [GeneratedRegex(Num + @"(?:сот\w*)")] private static partial Regex Sotikh();
    [GeneratedRegex(Num + @"(?:гектар\w*|га(?!\w))")] private static partial Regex Hectare();
    [GeneratedRegex(Num + @"(?:кв\w*|м2|м²|метр\w*)")] private static partial Regex Square();
}
