using Domain.Models;

namespace Domain.Language;

public enum ChatAction { Unknown, Hello, Help, Undo, Paint, SetTheme, Add, Remove, AskCost, AskSize, AskSun }
public record ChatCommand(ChatAction Action, RoomKind? Room = null, ProductKind? Product = null, string? Color = null, string? Theme = null);

/// <summary>Понимает простые команды без ИИ: «сделай диван синим», «убери телевизор», «добавь стол в кабинет».</summary>
public static class ChatInterpreter
{
    private static readonly (string Hex, string Pattern)[] Colors =
    [
        ("#2f5f98", @"син\w*|голуб\w*"), ("#4f7d4a", @"зелен\w*"),
        ("#b23b32", @"красн\w*"), ("#f7f5f0", @"бел\w*"),
        ("#26282b", @"черн\w*"), ("#8c8f93", @"сер\w*"),
        ("#e0b63c", @"желт\w*"), ("#7a5238", @"коричн\w*"),
        ("#d9cbb0", @"беж\w*"), ("#d98032", @"оранж\w*")
    ];

    private static readonly (ProductKind Kind, string Pattern)[] Products =
    [
        (ProductKind.KidsBed, @"детск\w* кроват\w*"), (ProductKind.Sofa, @"диван\w*"),
        (ProductKind.Tv, @"телевизор\w*|тв"), (ProductKind.CoffeeTable, @"журнальн\w*"),
        (ProductKind.Rug, @"ковер|ковр\w*"), (ProductKind.Fridge, @"холодильн\w*"),
        (ProductKind.Stove, @"плит(а|у|ы)|газплит\w*"), (ProductKind.DiningTable, @"обеденн\w*"),
        (ProductKind.Desk, @"письменн\w*|рабоч\w* стол\w*"), (ProductKind.Nightstand, @"тумбочк\w*"),
        (ProductKind.Bed, @"кроват\w*"), (ProductKind.Wardrobe, @"шкаф\w*"),
        (ProductKind.Bookshelf, @"книжн\w*"), (ProductKind.Washer, @"стиральн\w*"),
        (ProductKind.Dastarkhan, @"дастархан\w*|дастархон\w*|курпач\w*"), (ProductKind.Shower, @"душ\w*")
    ];

    private static readonly (string Code, string Pattern)[] Themes =
    [
        ("national", @"национальн\w*"), ("classic", @"классик\w*|классич\w*"),
        ("scandi", @"скандинав\w*"), ("modern", @"современн\w*")
    ];

    private const string Undo = @"отмен\w*|верни\w*";
    private const string RemoveWords = @"удали\w*|убери\w*";
    private const string AddWords = @"добав\w*|постав\w*";
    private const string CostWords = @"сомони\w*|цен\w*|стоит\w*|стоимост\w*|сколько ден\w*";
    private const string SizeWords = @"сколько (квадрат|метр|м2|м²)\w*|площад\w*|размер\w*";
    private const string SunWords = @"солнц\w*|светл\w*";
    private const string HelpWords = @"помо\w*|что (ты )?умеешь";
    private const string HelloWords = @"салам\w*|привет\w*|здравств\w*";
    private const string WallWords = @"стен\w*";

    public static ChatCommand Interpret(string input)
    {
        var s = Words.Normalize(input);
        // Сначала предметы, потом комнаты: «кухонный шкаф»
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
}
