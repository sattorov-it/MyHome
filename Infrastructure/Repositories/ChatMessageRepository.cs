using Domain.Interfaces;
using Domain.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class ChatMessageRepository(ApplicationDbContext context) : IChatMessageRepository
{
    public async Task<List<ChatMessage>> GetHistoryAsync(int homeId, Guid ownerId)
    {
        var messages = await context.Messages.AsNoTracking()
            .Where(m => m.HomeId == homeId && m.Home.OwnerId == ownerId)
            .OrderByDescending(m => m.Id)
            .Take(100)
            .ToListAsync();
        messages.Reverse();
        return messages;
    }

    public async Task<ChatMessage?> GetLastUndoAsync(int homeId) =>
        await context.Messages.Where(m => m.HomeId == homeId && m.UndoJson != null).OrderByDescending(m => m.Id).FirstOrDefaultAsync();

    public async Task AddMessagesAsync(params ChatMessage[] messages)
    {
        context.Messages.AddRange(messages);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync() => await context.SaveChangesAsync();
}
