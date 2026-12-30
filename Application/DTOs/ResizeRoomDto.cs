using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class ResizeRoomDto
{
    public int SpaceId { get; set; }
    [Range(1, 1000)]
    public double AreaM2 { get; set; }
}
