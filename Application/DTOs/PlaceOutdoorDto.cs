using Domain.Models;
using Domain.Planning;

namespace Application.DTOs;

public class PlaceOutdoorDto
{
    public OutdoorKind Kind { get; set; }
    public OutdoorPlace Place { get; set; }
}
