using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class MoveWallDto
{
    public int LeftSpaceId { get; set; }
    [Range(-5, 5)]
    public double ShiftM { get; set; }
}
