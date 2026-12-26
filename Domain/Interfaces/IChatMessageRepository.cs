using Domain.Models;

namespace Domain.Interfaces;

public interface IChatMessageRepository
{
    Task<List<ChatMessage>> GetHistoryAsync(int homeId, Guid ownerId);
    Task<ChatMessage?> GetLastUndoAsync(int homeId);
    Task AddMessagesAsync(params ChatMessage[] messages);
    Task SaveChangesAsync();
}
