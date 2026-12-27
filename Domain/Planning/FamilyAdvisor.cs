using Domain.Models;

namespace Domain.Planning;

public record Family(int Couples, int SingleAdults, int Children, int Elders, bool ManyGuests, bool WorksAtHome);
public record Advice(Dictionary<RoomKind, int> Rooms, double MinArea, double GoodArea, List<string> Reasons);

/// <summary>Человек не знает, сколько комнат нужно. Советуем по составу семьи.</summary>
public static class FamilyAdvisor
{
    public static Advice For(Family f)
    {
        var people = f.Couples * 2 + f.SingleAdults + f.Children + f.Elders;
        if (people is < 1 or > 20) throw new ArgumentException("Число людей должно быть от 1 до 20");
        var rooms = new Dictionary<RoomKind, int>();
        var why = new List<string>();
        var bedrooms = f.Couples + f.SingleAdults + (f.Elders + 1) / 2;
        rooms[RoomKind.Bedroom] = Math.Max(1, bedrooms);
        why.Add($"Спален: {rooms[RoomKind.Bedroom]}. У каждой пары и каждого взрослого своя комната");
        if (f.Elders > 0) why.Add("Для пожилых выбирайте спальню в том же ряду, где ванная");
        if (f.Children > 0) { rooms[RoomKind.Kids] = (f.Children + 1) / 2; why.Add($"Детских: {rooms[RoomKind.Kids]}. Не больше 2 детей в комнате"); }
        rooms[RoomKind.Bathroom] = Math.Max(1, (people + 3) / 4);
        why.Add($"Ванных: {rooms[RoomKind.Bathroom]}. Одна на каждые 4 человека");
        if (f.ManyGuests) { rooms[RoomKind.Guest] = 1; why.Add("Отдельная гостевая, потому что часто бывают гости"); }
        if (f.WorksAtHome) { rooms[RoomKind.Office] = 1; why.Add("Тихий кабинет для работы дома"); }
        if (people >= 5) { rooms[RoomKind.Storage] = 1; why.Add("Кладовая: в большой семье много вещей"); }

        var full = HousePlanner.Complete(rooms);
        return new Advice(rooms, Math.Ceiling(full.Sum(p => RoomRules.All[p.Key].MinArea * p.Value) * 1.25), Math.Ceiling(full.Sum(p => RoomRules.All[p.Key].Target * p.Value) * 1.14), why);
    }
}
