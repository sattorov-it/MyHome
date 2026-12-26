using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Domain.Language;
using Domain.Planning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAPI.Controllers;

/// <summary>Ёрӣ пеш аз сохтани лоиҳа</summary>
[ApiController]
[AllowAnonymous]
[EnableRateLimiting("public")]
[Route("api/v1/helpers")]
public class HelpersController(IHomeService service) : ControllerBase
{
    /// <summary>Матнро мефаҳмад: «6 сотих, ҳавз, 3 спални, 2 туалет»</summary>
    [HttpPost("understand")]
    public ApiResponse<ParsedWish> Understand(TextDto dto)
    {
        return service.Understand(dto);
    }

    /// <summary>Аз рӯи оила маслиҳат медиҳад, ки чанд хона лозим аст</summary>
    [HttpPost("family-advice")]
    public ApiResponse<Advice> FamilyAdvice(FamilyDto dto)
    {
        return service.Advise(dto);
    }
}
