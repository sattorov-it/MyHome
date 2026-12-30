using System.Text.RegularExpressions;
using Domain.Models;

namespace Domain.Language;

public enum ChatAction { Unknown, Hello, Help, Undo, Paint, SetTheme, Add, Remove, AskCost, AskSize, AskSun, Resize }
public record ChatCommand(ChatAction Action, RoomKind? Room = null, ProductKind? Product = null, string? Color = null, string? Theme = null, int? Floor = null)
{
    public double? Area { get; init; }      // новая площадь, м²
    public double? AreaChange { get; init; } // «увеличь на 3 квадрата»
    public int? Number { get; init; }        // «спальню 2»
}

/// <summary>Понимает простые команды без ИИ: «сделай диван синим», «убери телевизор», «добавь стол в кабинет».</summary>
public static class ChatInterpreter
{
    // окончания прилагательных: «серый», «белую» — но не «сервант» и не «белье»
    private const string End = "(ый|ий|ая|яя|ое|ее|ую|юю|ым|им|ой|ей|ого|его|ые|ие|ыми|ими|ых|их)";

    private static readonly (string Hex, string Pattern)[] Colors =
    [
        ("#7fb8e6", @"голуб\w*|осмонранг\w*"), ("#2f5f98", @"син" + End + @"|кабуд\w*"),
        ("#9ccc4f", @"салатов\w*"), ("#4f7d4a", @"зелен\w*|сабз\w*"),
        ("#7a2230", @"бордов\w*|вишнев\w*"), ("#b23b32", @"красн\w*|сурх\w*"),
        ("#f7f5f0", @"бел" + End + @"|белоснежн\w*|сафед\w*"), ("#26282b", @"черн" + End + @"|сиеҳ\w*"),
        ("#c0c5ca", @"серебр\w*|нуқраранг\w*"), ("#8c8f93", @"сер" + End + @"|хокистар\w*"),
        ("#c9a63c", @"золот\w*|тиллоранг\w*"), ("#e0b63c", @"желт\w*|зард\w*"),
        ("#7a5238", @"коричнев\w*|шоколадн\w*|қаҳваранг\w*"), ("#d9cbb0", @"беж\w*|кремов\w*|молочн\w*"),
        ("#d98032", @"оранжев\w*|норинҷ\w*"), ("#e58ca8", @"розов\w*|гулоби"),
        ("#7a5bb5", @"фиолетов\w*|сиренев\w*|бунафш\w*"), ("#2bb3b1", @"бирюзов\w*|фирузаранг\w*")
    ];

    private static readonly (ProductKind Kind, string Pattern)[] Products =
    [
        // спортивные вещи стоят первыми: «беговая дорожка» — не ковёр, «теннисный стол» — не обеденный
        (ProductKind.TennisTable, @"теннисн\w*( стол\w*)?"), (ProductKind.Treadmill, @"бегов\w* дорожк\w*|беговушк\w*"),
        (ProductKind.ExerciseBike, @"велотренажер\w*|тренажер(?!н)\w*"), (ProductKind.BenchPress, @"скам(ья|ью|ьи|ейк\w*)|штанг\w*"),
        (ProductKind.DumbbellRack, @"гантел\w*|гир(я|и|ю|ь|ей)"), (ProductKind.PunchingBag, @"боксерск\w*( груш\w*)?|груш(а|у|и|ей)"),
        (ProductKind.YogaMat, @"(коврик\w*|мат)( для)? йог(а|и|у)|йог(а|и|у)"), (ProductKind.PullUpBar, @"турник\w*|перекладин\w*|брусь\w*"),
        (ProductKind.KidsBed, @"детск\w* кроват\w*|колыбел\w*|люльк\w*|гаҳвора\w*"), (ProductKind.Sofa, @"диван\w*|соф(а|у|ы|ой)|кушетк\w*|тахт(а|у|ы|ой)"),
        (ProductKind.KitchenCabinet, @"кухонн\w* (шкаф|гарнитур)\w*|гарнитур\w*"), (ProductKind.Sink, @"мойк\w*|кухонн\w* раковин\w*"),
        (ProductKind.ShoeRack, @"обувн\w*( полк\w*)?|обувниц\w*"), (ProductKind.Shelf, @"стеллаж\w*"),
        (ProductKind.Toilet, @"унитаз\w*"), (ProductKind.Basin, @"раковин\w*|умывальник\w*|дастшуяк\w*|дастшӯяк\w*"),
        (ProductKind.Tv, @"телевизор\w*|телек\w*|телик\w*|плазм\w*|тв"), (ProductKind.CoffeeTable, @"журнальн\w*|мизча\w*"),
        (ProductKind.Rug, @"ковер|ковр\w*|палас\w*|дорожк\w*|қолин\w*|гилем\w*"), (ProductKind.Fridge, @"холодильн\w*|морозильн\w*|яхдон\w*"),
        (ProductKind.Stove, @"плит(а|у|ы|ой)|газплит\w*|духовк\w*|печь|печк\w*|дегдон\w*"), (ProductKind.DiningTable, @"обеденн\w*|миз(и|ҳои) хурок\w*"),
        (ProductKind.Desk, @"письменн\w*|рабоч\w* стол\w*|миз(и|ҳои) кор\w*"), (ProductKind.Nightstand, @"тумбочк\w*|комод\w*"),
        (ProductKind.Bed, @"кроват\w*|матрас\w*|лежанк\w*|кат(ро|и|ҳо)?"), (ProductKind.Wardrobe, @"шкаф\w*|гардероб(а|у|ы|ом)?|сервант\w*|шифон(ь)?ер\w*|ҷевон\w*"),
        (ProductKind.Bookshelf, @"книжн\w*|полк\w*|полок|полочк\w*|этажерк\w*|рафи китоб\w*"), (ProductKind.Washer, @"стиральн\w*|стиралк\w*|ҷомашуи\w*|мошини ҷомашуи\w*"),
        (ProductKind.Dastarkhan, @"дастархан\w*|дастархон\w*|курпач\w*"), (ProductKind.Shower, @"душ\w*"),
        (ProductKind.Desk, @"парт(а|у|ы|ой)"), (ProductKind.CoffeeTable, @"столик\w*"),
        (ProductKind.DiningTable, @"стол(а|у|ы|ом)?|миз") // просто «стол» — обеденный
    ];

    private static readonly (string Code, string Pattern)[] Themes =
    [
        ("national", @"национальн\w*|восточн\w*|таджикск\w* стил\w*|милли\w*"), ("classic", @"классик\w*|классич\w*"),
        ("scandi", @"скандинав\w*|сканди|скандистил\w*"), ("modern", @"современн\w*|модерн\w*|минимализм\w*|лофт\w*|хай ?-?тек\w*|замонави\w*")
    ];

    private const string Undo = @"отмен\w*|верни\w*|назад|как было|бекор\w*|баргардон\w*";
    private const string RemoveWords = @"удали\w*|убери\w*|убра\w*|уберите|выброс\w*|выкин\w*|вынес\w*|сними\w*|снять|очисти\w*|нест кун\w*|бардор\w*|тоза кун\w*";
    private const string AddWords = @"добав\w*|постав\w*|установ\w*|принес\w*|повес\w*|положи\w*|вставь\w*|нужен|нужна|нужно|надо|хочу|купи\w*|размести\w*|илова\w*|гузор\w*|мехоҳам";
    // вопрос-совет: на него отвечают, но ничего не меняют
    private const string AdviceWords = @"посовет\w*|совет\w*|как (лучше|правильно|\w+ть)|что лучше|как(ой|ую|ие) лучше|или лучше|почему|зачем|чем отлича\w*|можно ли|нужен ли|маслиҳат\w*|чаро|чи тавр";
    private const string CostWords = @"сомони\w*|почем|дорого|бюджет\w*|смет\w*|расход\w*|нарх\w*|цен\w*|стоит\w*|стоимост\w*|сколько ден\w*";
    private const string SizeWords = @"метраж\w*|габарит\w*|сколько (квадрат|метр|м2|м²)\w*|площад\w*|размер\w*|чанд (квадрат|метр)\w*|андоза\w*|масоҳат\w*";
    private const string SunWords = @"солнц\w*|светл\w*|офтоб\w*|равшан\w*";
    private const string HelpWords = @"помо\w*|подскаж\w*|команд\w*|что (ты )?умеешь";
    private const string HelloWords = @"добр(ый|ое|ого) (день|вечер|утро|времени)|хай|салом\w*|ассалом\w*|салам\w*|привет\w*|здравств\w*";
    private const string WallWords = @"стен\w*|девор\w*";
    // ё и ӣ к этому времени уже заменены на е и и
    private const string UpperWords = @"(2|втор\w*) этаж\w*|наверху|сверху|ошенаи (2|дуюм)|2 ошена|дар боло";
    private const string GroundWords = @"(1|перв\w*) этаж\w*|внизу|ошенаи (1|якум)|1 ошена|дар поен";

    private const string Unit = @"(кв\w*|м2|м²|метр\w*)";

    /// <summary>«сделай спальню 2 20 квадратов», «увеличь кухню на 3 метра».</summary>
    private static ChatCommand? Resize(string s, RoomKind room)
    {
        var text = Regex.Replace(s, UpperWords + "|" + GroundWords, " ");
        var pattern = Words.Rooms.First(r => r.Kind == room).Pattern;
        // номер комнаты: «спальню 2», «вторую спальню»
        int? number = null;
        if (Regex.Match(text, "(?:" + pattern + @")\s*(?:номер\s*|№\s*)?(?<n>[1-9])(?!\d|[.,]\d|\s*" + Unit + ")") is { Success: true } m) number = int.Parse(m.Groups["n"].Value);
        else if (Regex.Match(text, @"(?<o>перв|втор|трет)\w*\s+(?:" + pattern + ")") is { Success: true } o) number = o.Groups["o"].Value switch { "перв" => 1, "втор" => 2, _ => 3 };
        if (number is not null) text = Regex.Replace(text, "(?<=(?:" + pattern + @")\s*(?:номер\s*|№\s*)?)" + number + @"(?!\d|[.,]\d|\s*" + Unit + ")", " ");

        if (Words.Has(text, @"ширин\w*|длин\w*|глубин\w*")) return null;
        var value = Regex.Match(text, @"(\d+(?:[.,]\d+)?)\s*" + Unit);
        if (!value.Success) value = Regex.Match(text, @"(?<!\w)(?:до|на)\s+(\d+(?:[.,]\d+)?)(?!\d)");
        if (!value.Success) return null;
        var size = double.Parse(value.Groups[1].Value.Replace(',', '.'), System.Globalization.CultureInfo.InvariantCulture);

        var sign = Words.Has(text, @"увелич\w*|расшир\w*|добавь") ? 1 : Words.Has(text, @"уменьш\w*|сократи\w*") ? -1 : 0;
        var relative = sign != 0 && Regex.IsMatch(text, @"(?<!\w)на\s+" + Regex.Escape(value.Groups[1].Value));
        return new ChatCommand(ChatAction.Resize, room) { Number = number, Area = relative ? null : size, AreaChange = relative ? sign * size : null };
    }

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
        if (IsAdvice(input) && command.Action is ChatAction.Paint or ChatAction.Add or ChatAction.Remove or ChatAction.SetTheme or ChatAction.AskSun or ChatAction.Help or ChatAction.Resize)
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
        if (room is { } target && product is null && Resize(s, target) is { } resize) return resize;
        if (Words.Has(s, CostWords)) return new(ChatAction.AskCost);
        if (Words.Has(s, SizeWords)) return new(ChatAction.AskSize, room);
        if (Words.Has(s, SunWords)) return new(ChatAction.AskSun);
        if (Words.Has(s, HelpWords)) return new(ChatAction.Help);
        return Words.Has(s, HelloWords) && s.Length < 40 ? new(ChatAction.Hello) : new(ChatAction.Unknown);
    }
}
