using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WebAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/homes/{id:int}")]
public class VotesController(IVoteService service) : ControllerBase
{
    /// <summary>Код ссылки для семьи: они без регистрации смотрят планы и голосуют</summary>
    [HttpPost("share")]
    public async Task<ApiResponse<string>> Share(int id)
    {
        return await service.ShareAsync(id);
    }

    [HttpDelete("share")]
    public async Task<ApiResponse<bool>> StopSharing(int id)
    {
        return await service.StopSharingAsync(id);
    }

    [HttpGet("votes")]
    public async Task<ApiResponse<List<GetVoteResultDto>>> GetVotes(int id)
    {
        return await service.GetVotesAsync(id);
    }
}
