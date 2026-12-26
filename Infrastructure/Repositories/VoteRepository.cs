using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class VoteRepository(ApplicationDbContext context) : IVoteRepository
{
    public async Task<Vote?> GetVoteAsync(int variantId, string voterName) =>
        await context.Votes.FirstOrDefaultAsync(v => v.VariantId == variantId && v.VoterName == voterName);

    public async Task AddVoteAsync(Vote vote)
    {
        context.Votes.Add(vote);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync() => await context.SaveChangesAsync();
}
