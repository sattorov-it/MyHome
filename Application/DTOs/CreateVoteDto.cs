using System.ComponentModel.DataAnnotations;

namespace Application.DTOs;

public class CreateVoteDto
{
    public int VariantId { get; set; }
    [Required, StringLength(40, MinimumLength = 2)]
    public string VoterName { get; set; } = null!;
    [Range(1, 5)]
    public int Stars { get; set; }
    [StringLength(300)]
    public string? Comment { get; set; }
}
