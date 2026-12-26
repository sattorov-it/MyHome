using MyHome.Domain.Model;

namespace MyHome.Domain.Planning;

public record Family(int Couples, int SingleAdults, int Children, int Elders, bool ManyGuests, bool WorksAtHome);
public record Advice(Dictionary<RoomKind, int> Rooms, double MinArea, double GoodArea, List<string> Reasons);

/// <summary>Одам намедонад, ки чанд хона лозим аст. Аз рӯи оила маслиҳат медиҳем.</summary>
public static class FamilyAdvisor
{
    public static Advice For(Family f)
    {
        var people = f.Couples * 2 + f.SingleAdults + f.Children + f.Elders;
        if (people is < 1 or > 20) throw new ArgumentException("Шумораи одамон бояд аз 1 то 20 бошад");
        var rooms = new Dictionary<RoomKind, int>();
        var why = new List<string>();
        var bedrooms = f.Couples + f.SingleAdults + (f.Elders + 1) / 2;
        rooms[RoomKind.Bedroom] = Math.Max(1, bedrooms);
        why.Add($"{rooms[RoomKind.Bedroom]} хонаи хоб: ҳар ҷуфт ва ҳар калонсол хонаи худро дорад");
        if (f.Elders > 0) why.Add("Барои пиронсолон хонаи хоб дар ҳамон қаторе интихоб кунед, ки ҳаммом ҳаст");
        if (f.Children > 0) { rooms[RoomKind.Kids] = (f.Children + 1) / 2; why.Add($"{rooms[RoomKind.Kids]} хонаи кӯдакон: дар як хона на зиёда аз 2 кӯдак"); }
        rooms[RoomKind.Bathroom] = Math.Max(1, (people + 3) / 4);
        why.Add($"{rooms[RoomKind.Bathroom]} ҳаммом: барои ҳар 4 одам яктогӣ");
        if (f.ManyGuests) { rooms[RoomKind.Guest] = 1; why.Add("Меҳмонхонаи алоҳида, чунки меҳмон бисёр меояд"); }
        if (f.WorksAtHome) { rooms[RoomKind.Office] = 1; why.Add("Кабинети ором барои кор дар хона"); }
        if (people >= 5) { rooms[RoomKind.Storage] = 1; why.Add("Анбор: дар оилаи калон чиз бисёр мешавад"); }

        var full = HousePlanner.Complete(rooms);
        return new Advice(rooms, Math.Ceiling(full.Sum(p => RoomRules.All[p.Key].MinArea * p.Value) * 1.25), Math.Ceiling(full.Sum(p => RoomRules.All[p.Key].Target * p.Value) * 1.14), why);
    }
}
