using System.Text.RegularExpressions;
using Domain.Models;

namespace Domain.Language;

public enum ChatAction { Unknown, Hello, Help, Undo, Paint, SetTheme, Add, Remove, AskCost, AskSize, AskSun }
public record ChatCommand(ChatAction Action, RoomKind? Room = null, ProductKind? Product = null, string? Color = null, string? Theme = null, int? Floor = null);

/// <summary>Понимает простые команды без ИИ: «сделай диван синим», «убери телевизор», «добавь стол в кабинет».</summary>
public static class ChatInterpreter
{
    private static readonly (string Hex, string Pattern)[] Colors =
    [
        ("#2f5f98", @"син\w*|голуб\w*|кабуд\w*"), ("#4f7d4a", @"зелен\w*|сабз\w*"),
        ("#b23b32", @"красн\w*|сурх\w*"), ("#f7f5f0", @"бел\w*|сафед\w*"),
        ("#26282b", @"черн\w*|сиеҳ\w*"), ("#8c8f93", @"сер\w*|хокистар\w*"),
        ("#e0b63c", @"желт\w*|зард\w*"), ("#7a5238", @"коричн\w*|қаҳваранг\w*"),
        ("#d9cbb0", @"беж\w*"), ("#d98032", @"оранж\w*|норинҷ\w*")
    ];

    private static readonly (ProductKind Kind, string Pattern)[] Products =
    [
        (ProductKind.KidsBed, @"детск\w* кроват\w*"), (ProductKind.Sofa, @"диван\w*"),
        (ProductKind.KitchenCabinet, @"кухонн\w* (шкаф|гарнитур)\w*|гарнитур\w*"), (ProductKind.Sink, @"мойк\w*|кухонн\w* раковин\w*"),
        (ProductKind.ShoeRack, @"обувн\w*( полк\w*)?|обувниц\w*"), (ProductKind.Shelf, @"стеллаж\w*"),
        (ProductKind.Toilet, @"унитаз\w*"), (ProductKind.Basin, @"раковин\w*|умывальник\w*|дастшуяк\w*|дастшӯяк\w*"),
        (ProductKind.Tv, @"телевизор\w*|телек\w*|тв"), (ProductKind.CoffeeTable, @"журнальн\w*|мизча\w*"),
        (ProductKind.Rug, @"ковер|ковр\w*|қолин\w*|гилем\w*"), (ProductKind.Fridge, @"холодильн\w*|яхдон\w*"),
        (ProductKind.Stove, @"плит(а|у|ы)|газплит\w*"), (ProductKind.DiningTable, @"обеденн\w*|миз(и|ҳои) хурок\w*"),
        (ProductKind.Desk, @"письменн\w*|рабоч\w* стол\w*|миз(и|ҳои) кор\w*"), (ProductKind.Nightstand, @"тумбочк\w*"),
        (ProductKind.Bed, @"кроват\w*|кат(ро|и|ҳо)?"), (ProductKind.Wardrobe, @"шкаф\w*|ҷевон\w*"),
        (ProductKind.Bookshelf, @"книжн\w*|полк\w*|полок|рафи китоб\w*"), (ProductKind.Washer, @"стиральн\w*|ҷомашуи\w*|мошини ҷомашуи\w*"),
        (ProductKind.Dastarkhan, @"дастархан\w*|дастархон\w*|курпач\w*"), (ProductKind.Shower, @"душ\w*"),
        (ProductKind.DiningTable, @"стол(а|у|ы|ом)?|миз") // просто «стол» — обеденный
    ];

    private static readonly (string Code, string Pattern)[] Themes =
    [
        ("national", @"национальн\w*|милли\w*"), ("classic", @"классик\w*|классич\w*"),
        ("scandi", @"скандинав\w*"), ("modern", @"современн\w*|замонави\w*")
    ];

    private const string Undo = @"отмен\w*|верни\w*|бекор\w*|баргардон\w*";
    private const string RemoveWords = @"удали\w*|убери\w*|нест кун\w*|бардор\w*|тоза кун\w*";
    private const string AddWords = @"добав\w*|постав\w*|хочу|купи\w*|размести\w*|илова\w*|гузор\w*|мехоҳам";
    // вопрос-совет: на него отвечают, но ничего не меняют
    private const string AdviceWords = @"посовет\w*|совет\w*|как (лучше|правильно|\w+ть)|что лучше|как(ой|ую|ие) лучше|или лучше|почему|зачем|чем отлича\w*|можно ли|нужен ли|маслиҳат\w*|чаро|чи тавр";
    private const string CostWords = @"сомони\w*|нарх\w*|цен\w*|стоит\w*|стоимост\w*|сколько ден\w*";
    private const string SizeWords = @"сколько (квадрат|метр|м2|м²)\w*|площад\w*|размер\w*|чанд (квадрат|метр)\w*|андоза\w*|масоҳат\w*";
    private const string SunWords = @"солнц\w*|светл\w*|офтоб\w*|равшан\w*";
    private const string HelpWords = @"помо\w*|что (ты )?умеешь";
    private const string HelloWords = @"салом\w*|ассалом\w*|салам\w*|привет\w*|здравств\w*";
    private const string WallWords = @"стен\w*|девор\w*";
    // ё и ӣ к этому времени уже заменены на е и и
    private const string UpperWords = @"(2|втор\w*) этаж\w*|наверху|сверху|ошенаи (2|дуюм)|2 ошена|дар боло";
    private const string GroundWords = @"(1|перв\w*) этаж\w*|внизу|ошенаи (1|якум)|1 ошена|дар поен";

    public static bool IsAdvice(string input) => Words.Has(Words.Normalize(input), AdviceWords);

    /// <summary>Ищет в тексте мебель из базы по названию: «поставь пуфик» найдёт «Пуфик (эконом)».</summary>
    public static Product? FindByName(string input, IEnumerable<Product> catalog)
    {
        var text = Words.Normalize(input);
        return catalog.OrderByDescending(p => BaseName(p).Length).FirstOrDefault(p => BaseName(p).Split(' ', StringSplitOptions.RemoveEmptyEntries) is { Length: > 0 } parts
            // окончания в русском меняются, поэтому сравниваем начало слова
            && parts.All(w => Words.Has(text, Regex.Escape(w.Length > 4 ? w[..^2] : w) + @"\w{0,3}")));
    }

    /// <summary>Название без уровня: «Диван (эконом)» → «диван».</summary>
    public static string BaseName(Product p) => Words.Normalize(p.Name.Split('(')[0]);

    /// <param name="named">Мебель, найденная в тексте по названию из базы.</param>
    public static ChatCommand Interpret(string input, ProductKind? named = null)
    {
        var text = Words.Normalize(input);
        int? floor = Words.Has(text, UpperWords) ? 2 : Words.Has(text, GroundWords) ? 1 : null;
        var command = Command(input, named);
        // «как лучше покрасить стены?» — это вопрос, а не приказ
        if (IsAdvice(input) && command.Action is ChatAction.Paint or ChatAction.Add or ChatAction.Remove or ChatAction.SetTheme or ChatAction.AskSun or ChatAction.Help)
            command = new(ChatAction.Unknown);
        return command with { Floor = floor };
    }

    private static ChatCommand Command(string input, ProductKind? named)
    {
        var s = Words.Normalize(input);
        // Сначала предметы, потом комнаты: «кухонный шкаф»
        var product = Words.Has(s, @"кухонн\w* раковин\w*") ? ProductKind.Sink : named ?? Products.Where(p => Words.Has(s, p.Pattern)).Select(p => (ProductKind?)p.Kind).FirstOrDefault();
        var room = Words.Rooms.Where(r => Words.Has(s, r.Pattern) && !(product == ProductKind.Shower && r.Kind == RoomKind.Bathroom)).Select(r => (RoomKind?)r.Kind).FirstOrDefault();
        var color = Colors.Where(c => Words.Has(s, c.Pattern)).Select(c => c.Hex).FirstOrDefault();
        var theme = Themes.Where(t => Words.Has(s, t.Pattern)).Select(t => t.Code).FirstOrDefault();

        if (Words.Has(s, Undo)) return new(ChatAction.Undo);
        if (color is not null && product is not null) return new(ChatAction.Paint, room, product, color);
        if (color is not null && (Words.Has(s, WallWords) || room is not null)) return new(ChatAction.Paint, room, null, color);
        if (product is not null && Words.Has(s, RemoveWords)) return new(ChatAction.Remove, room, product);
        if (product is not null && Words.Has(s, AddWords)) return new(ChatAction.Add, room, product);
        if (theme is not null) return new(ChatAction.SetTheme, Theme: theme);
        if (Words.Has(s, CostWords)) return new(ChatAction.AskCost);
        if (Words.Has(s, SizeWords)) return new(ChatAction.AskSize, room);
        if (Words.Has(s, SunWords)) return new(ChatAction.AskSun);
        if (Words.Has(s, HelpWords)) return new(ChatAction.Help);
        return Words.Has(s, HelloWords) && s.Length < 40 ? new(ChatAction.Hello) : new(ChatAction.Unknown);
    }
}
