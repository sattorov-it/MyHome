namespace Application.DTOs;

public class MoveOpeningDto
{
    public int OpeningId { get; set; }
    /// <summary>Куда перетащили, в метрах от переднего левого угла дома.</summary>
    public double X { get; set; }
    public double Y { get; set; }
}
