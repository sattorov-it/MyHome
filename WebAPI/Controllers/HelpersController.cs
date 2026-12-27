using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Domain.Language;
using Domain.Planning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAPI.Controllers;

/// <summary>Помощь перед созданием проекта</summary>
[ApiController]
[AllowAnonymous]
[EnableRateLimiting("public")]
[Route("api/v1/helpers")]
public class HelpersController(IHomeService service) : ControllerBase
{
    /// <summary>Понимает текст: «6 соток, бассейн, 3 спальни, 2 туалета»</summary>
    [HttpPost("understand")]
    public ApiResponse<ParsedWish> Understand(TextDto dto)
    {
        return service.Understand(dto);
    }

    /// <summary>Советует по составу семьи, сколько комнат нужно</summary>
    [HttpPost("family-advice")]
    public ApiResponse<Advice> FamilyAdvice(FamilyDto dto)
    {
        return service.Advise(dto);
    }
}
