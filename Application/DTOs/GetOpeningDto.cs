using Domain.Models;

namespace Application.DTOs;

public class GetOpeningDto
{
    public int Id { get; set; }
    public OpeningKind Kind { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public double Length { get; set; }
    public bool Horizontal { get; set; }
}
