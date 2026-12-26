using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class FamilyDto
{
    [Range(0, 10)]
    public int Couples { get; set; }
    [Range(0, 10)]
    public int SingleAdults { get; set; }
    [Range(0, 15)]
    public int Children { get; set; }
    [Range(0, 6)]
    public int Elders { get; set; }
    public bool ManyGuests { get; set; }
    public bool WorksAtHome { get; set; }
}
