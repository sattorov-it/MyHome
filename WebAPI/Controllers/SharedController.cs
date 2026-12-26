using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAPI.Controllers;

[ApiController]
[AllowAnonymous]
[EnableRateLimiting("public")]
[Route("api/v1/shared")]
public class SharedController(IVoteService service) : ControllerBase
{
    [HttpGet("{code}")]
    public async Task<ApiResponse<GetSharedHomeDto>> GetShared(string code)
    {
        return await service.GetSharedAsync(code);
    }

    [HttpPost("{code}/votes")]
    public async Task<ApiResponse<bool>> AddVote(string code, CreateVoteDto dto)
    {
        return await service.AddVoteAsync(code, dto);
    }
}
