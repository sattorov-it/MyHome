using System.Text.RegularExpressions;
using MyHome.Domain.Model;

namespace MyHome.Domain.Language;

public enum ChatAction { Unknown, Hello, Help, Undo, Paint, SetTheme, Add, Remove, AskCost, AskSize, AskSun }
public enum Lang { Tg, Ru, En }
public record ChatCommand(ChatAction Action, RoomKind? Room = null, ProductKind? Product = null, string? Color = null, string? Theme = null);

/// <summary>Фармонҳои оддиро бе AI мефаҳмад: «диванро кабуд кун», «убери телевизор», «add a desk to the office».</summary>
public static class ChatInterpreter
{
    private static readonly (string Hex, string Pattern)[] Colors =
    [
        ("#2f5f98", @"кабуд\w*|син\w*|голуб\w*|blue|kabud\w*"), ("#4f7d4a", @"сабз\w*|зелен\w*|зелён\w*|green|sabz\w*"),
        ("#b23b32", @"сурх\w*|красн\w*|red|surx\w*"), ("#f7f5f0", @"сафед\w*|бел\w*|white|safed\w*"),
        ("#26282b", @"сиеҳ\w*|черн\w*|чёрн\w*|black|siyoh\w*"), ("#8c8f93", @"хокистар\w*|сер\w*|gr[ae]y|xokistar\w*"),
        ("#e0b63c", @"зард\w*|желт\w*|жёлт\w*|yellow|zard\w*"), ("#7a5238", @"қаҳваранг\w*|қаҳваи\w*|коричн\w*|brown|qahva\w*|kahva\w*"),
        ("#d9cbb0", @"беж\w*|beige|bej\w*"), ("#d98032", @"норинҷ\w*|оранж\w*|orange|norinj\w*")
    ];

    private static readonly (ProductKind Kind, string Pattern)[] Products =
    [
        (ProductKind.KidsBed, @"кат(и|ҳои) (кӯдак|бача)\w*|детск\w* кроват\w*|kids? beds?"), (ProductKind.Sofa, @"диван\w*|sofas?|couch|divan\w*"),
        (ProductKind.Tv, @"телевизор\w*|тв|tv|televizor\w*"), (ProductKind.CoffeeTable, @"мизча\w*|журнальн\w*|coffee tables?|mizcha\w*"),
        (ProductKind.Rug, @"қолин\w*|гилем\w*|ковер|ковр\w*|rugs?|carpets?|qolin\w*|kolin\w*|gilem\w*"), (ProductKind.Fridge, @"яхдон\w*|холодильн\w*|fridges?|refrigerators?|yaxdon\w*|xol\w*nik\w*"),
        (ProductKind.Stove, @"плит(а|у|ы|аро)|газплит\w*|stoves?|plita\w*"), (ProductKind.DiningTable, @"миз(и|ҳои) хурок\w*|обеденн\w*|dining tables?"),
        (ProductKind.Desk, @"миз(и|ҳои) кор\w*|письменн\w*|desks?|miz(i)? kor\w*"), (ProductKind.Nightstand, @"тумбочк\w*|nightstands?|tumbochk\w*"),
        (ProductKind.Bed, @"кат(ро|и|ҳо)?|кроват\w*|beds?|kat(ro)?|krovat\w*"), (ProductKind.Wardrobe, @"шкаф\w*|ҷевон\w*|wardrobes?|closets?|shkaf\w*|jevon\w*"),
        (ProductKind.Bookshelf, @"рафи китоб\w*|китобдон\w*|книжн\w*|book ?shel(f|ves)|kitobdon\w*"), (ProductKind.Washer, @"мошини ҷомашуи\w*|ҷомашуи\w*|стиральн\w*|washers?|washing machines?|jomashu\w*"),
        (ProductKind.Dastarkhan, @"дастархон\w*|курпача\w*|dastarxon\w*|dastarkhans?|kurpacha\w*"), (ProductKind.Shower, @"душ\w*|showers?|dush\w*")
    ];

    private static readonly (string Code, string Pattern)[] Themes =
    [
        ("national", @"милли\w*|национальн\w*|национальн\w*|national|milli\w*"), ("classic", @"классик\w*|классич\w*|classic\w*|klassik\w*"),
        ("scandi", @"скандинав\w*|scandi\w*|skandi\w*"), ("modern", @"замонави\w*|муосир\w*|современн\w*|modern|zamonavi\w*")
    ];

    private const string Undo = @"бекор\w*|отмен\w*|undo|bekor\w*|баргардон\w*";
    private const string RemoveWords = @"нест кун\w*|гир|бардор\w*|удали\w*|убери\w*|remove|delete|nest kun\w*|bardor\w*";
    private const string AddWords = @"илова\w*|мон|гузор\w*|добав\w*|постав\w*|add|put|place|ilova\w*|guzor\w*";
    private const string CostWords = @"нарх\w*|пул\w*|сомони\w*|арзиш\w*|цен\w*|стоит\w*|стоимост\w*|сколько ден\w*|costs?|price\w*|money|narx\w*|somoni\w*|pul\w*";
    private const string SizeWords = @"чанд (квадрат|метр|м2|м²)\w*|андоза\w*|масоҳат\w*|площад\w*|размер\w*|how big|size|area|chand (kvadrat|metr)\w*|andoza\w*";
    private const string SunWords = @"офтоб\w*|равшан\w*|солнц\w*|светл\w*|sun\w*|bright\w*|oftob\w*";
    private const string HelpWords = @"ерӣ|ери|кумак\w*|чи метавони\w*|помо\w*|что умеешь|help|what can you|yordam\w*|kumak\w*|chi metavoni\w*";
    private const string HelloWords = @"салом\w*|ассалом\w*|привет\w*|здравств\w*|hello|hi|salom\w*|assalom\w*";
    private const string WallWords = @"девор\w*|стен\w*|walls?|devor\w*";

    public static ChatCommand Interpret(string input)
    {
        var s = Words.Normalize(input);
        // Аввал чизҳо, баъд хонаҳо: «шкафи ошхона»
        var product = Products.Where(p => Words.Has(s, p.Pattern)).Select(p => (ProductKind?)p.Kind).FirstOrDefault();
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

    public static Lang Detect(string input)
    {
        var s = input.ToLowerInvariant();
        if (Regex.IsMatch(s, "[ӣӯғқҳҷ]")) return Lang.Tg;
        if (Regex.IsMatch(s, "[ыщьэ]")) return Lang.Ru;
        if (Regex.IsMatch(s, "[а-яё]")) return Words.Has(Words.Normalize(s), @"и|в|на|добав\w*|убери|удали|цена|сколько|привет|помоги|дом\w*|комнат\w*|красн\w*|син\w*|бел\w*|нужн\w*") ? Lang.Ru : Lang.Tg;
        return Words.Has(s, @"the|a|an|is|to|add|remove|make|paint|how|what|hello|hi|help|undo|delete|my|house|please|style") ? Lang.En : Lang.Tg;
    }
}
