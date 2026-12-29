namespace Domain.Models;

public class RoomWish : Entity { public int HomeId { get; set; } public Home Home { get; set; } = null!; public RoomKind Kind { get; set; } public int Count { get; set; } public int Floor { get; set; } = 1; }
