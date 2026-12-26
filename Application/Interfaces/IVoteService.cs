using Application.DTOs;
using Application.Responses;

namespace Application.Interfaces;

public interface IVoteService
{
    Task<ApiResponse<string>> ShareAsync(int homeId);
    Task<ApiResponse<bool>> StopSharingAsync(int homeId);
    Task<ApiResponse<GetSharedHomeDto>> GetSharedAsync(string code);
    Task<ApiResponse<bool>> AddVoteAsync(string code, CreateVoteDto dto);
    Task<ApiResponse<List<GetVoteResultDto>>> GetVotesAsync(int homeId);
}
