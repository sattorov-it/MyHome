namespace Application.DTOs;

public class GetVoteResultDto
{
    public int VariantId { get; set; }
    public int Number { get; set; }
    public int Votes { get; set; }
    public double Average { get; set; }
    public List<string> Comments { get; set; } = [];
}
