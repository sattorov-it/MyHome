using System.Globalization;
using System.Text.RegularExpressions;
using Domain.Models;

namespace Domain.Language;

public record ParsedWish(HomeKind? Kind, double? AreaM2, Dictionary<RoomKind, int> Rooms, bool Pool, bool Garage, bool Terrace);

/// <summary>Слова на русском, английском и таджикском (кириллица и латиница).</summary>
public static partial class Words
{
    public static readonly (RoomKind Kind, string Pattern)[] Rooms =
    [
        (RoomKind.Kids, @"хона(и|ҳои)? (кӯдак|бачаг|бачаҳо)\w*|детск\w*|kids? ?rooms?|xona(i|hoi) (kudak|bacha)\w*|detsk\w*"),
        (RoomKind.Bedroom, @"спал\w*|хона(и|ҳои)? хоб\w*|хобгоҳ\w*|bed ?rooms?|spaln\w*|xona(i|hoi) xob\w*|xobgoh\w*"),
        (RoomKind.Guest, @"меҳмонхона\w*|гостев\w*|guest ?rooms?|mehmonxona\w*|mehmonkhona\w*"),
        (RoomKind.Bathroom, @"туалет\w*|ҳаммом\w*|ҳоҷатхона\w*|сануз\w*|ванн\w*|душ\w*|toilets?|bath ?rooms?|wc|tualet\w*|hammom\w*|sanuz\w*|vann\w*"),
        (RoomKind.Kitchen, @"ошхона\w*|кухн\w*|kitchens?|oshxona\w*|oshkhona\w*|kuxn\w*"),
        (RoomKind.Office, @"кабинет\w*|хонаи кор\w*|offices?|kabinet\w*"),
        (RoomKind.Storage, @"анбор\w*|кладов\w*|storage|anbor\w*"),
        (RoomKind.Hall, @"даҳлез\w*|прихож\w*|hallway|dahlez\w*"),
        (RoomKind.Living, @"зал\w*|гостин\w*|living ?rooms?|zal\w*")
    ];
    public const string Pool = @"бассейн\w*|ҳавз\w*|pools?|bas+e(y|i)n\w*|havz\w*";
    public const string Garage = @"гараж\w*|garages?|garazh\w*|garaj\w*";
    public const string Terrace = @"айвон\w*|террас\w*|веранд\w*|terraces?|ayvon\w*|teras\w*";

    public static string Normalize(string s) => Spaces().Replace(s.ToLowerInvariant().Replace('ё', 'е').Replace('ӣ', 'и').Replace('’', '\''), " ").Trim();
    public static bool Has(string text, string pattern) => Regex.IsMatch(text, @"(?<!\w)(" + pattern + @")(?!\w)");
    [GeneratedRegex(@"\s+")] private static partial Regex Spaces();
}

public static partial class WishParser
{
    private static readonly Dictionary<string, int> Numbers = new()
    {
        ["як"] = 1, ["якто"] = 1, ["ду"] = 2, ["дуто"] = 2, ["се"] = 3, ["сето"] = 3, ["чор"] = 4, ["чорто"] = 4, ["панҷ"] = 5, ["шаш"] = 6,
        ["один"] = 1, ["одна"] = 1, ["два"] = 2, ["две"] = 2, ["три"] = 3, ["четыре"] = 4, ["пять"] = 5, ["шесть"] = 6,
        ["one"] = 1, ["two"] = 2, ["three"] = 3, ["four"] = 4, ["five"] = 5, ["six"] = 6, ["yak"] = 1, ["yakto"] = 1, ["du"] = 2, ["duto"] = 2, ["seto"] = 3, ["chor"] = 4, ["chorto"] = 4, ["panj"] = 5, ["shash"] = 6
    };

    public static ParsedWish Parse(string input)
    {
        var s = Words.Normalize(input);
        // «один», «два», «three» → 1, 2, 3
        s = Word().Replace(s, m => Numbers.TryGetValue(m.Value, out var n) ? n.ToString() : m.Value);

        HomeKind? kind = Words.Has(s, @"квартир\w*|apartments?|flat|kvartir\w*") ? HomeKind.Apartment : null;
        double? area = null;
        if (Sotikh().Match(s) is { Success: true } a) { area = Number(a) * 100; kind ??= HomeKind.Land; }
        else if (Hectare().Match(s) is { Success: true } h) { area = Number(h) * 10000; kind ??= HomeKind.Land; }
        else if (Square().Match(s) is { Success: true } m) { area = Number(m); kind ??= Words.Has(s, @"замин\w*|участ\w*|land|plot|zamin\w*|ҳавли\w*|havli\w*") ? HomeKind.Land : HomeKind.Apartment; }
        kind ??= Words.Has(s, @"замин\w*|участ\w*|land|plot|zamin\w*|ҳавли\w*|havli\w*") ? HomeKind.Land : null;

        var rooms = new Dictionary<RoomKind, int>();
        var rest = s;
        foreach (var (room, pattern) in Words.Rooms)
            rest = Regex.Replace(rest, @"(?<!\w)(?:(?<n>\d{1,2})\s*(?:-?\s*(?:та|то|адад|ta|to|х|шт)\s+)?)?(?:" + pattern + @")(?!\w)", m =>
            {
                rooms[room] = Math.Min(20, rooms.GetValueOrDefault(room) + (m.Groups["n"].Success ? int.Parse(m.Groups["n"].Value) : 1));
                return " ";
            });
        return new ParsedWish(kind, area, rooms.Where(r => r.Value > 0).ToDictionary(), Words.Has(s, Words.Pool), Words.Has(s, Words.Garage), Words.Has(s, Words.Terrace));
    }

    private static double Number(Match m) => double.Parse(m.Groups[1].Value.Replace(',', '.'), CultureInfo.InvariantCulture);
    private const string Num = @"(\d+(?:[.,]\d+)?)\s*";
    [GeneratedRegex(@"\w+")] private static partial Regex Word();
    [GeneratedRegex(Num + @"(?:сот\w*|sot\w*)")] private static partial Regex Sotikh();
    [GeneratedRegex(Num + @"(?:гектар\w*|га(?!\w)|hectares?|gektar\w*)")] private static partial Regex Hectare();
    [GeneratedRegex(Num + @"(?:кв\w*|м2|м²|метр\w*|kv\w*|m2|m²|sq\w*|metr\w*)")] private static partial Regex Square();
}
