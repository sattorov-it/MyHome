using System.Security.Cryptography;
using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;

namespace Application.Services;

public class VoteService(IHomeRepository homeRepository, IVariantRepository variantRepository, IVoteRepository voteRepository, ICurrentUserService currentUser) : IVoteService
{
    public async Task<ApiResponse<string>> ShareAsync(int homeId)
    {
        var home = await OwnAsync(homeId);
        if (home.Variants.Count == 0) throw AppException.Bad("Сначала создайте план");

        home.ShareCode ??= Convert.ToHexString(RandomNumberGenerator.GetBytes(8)).ToLowerInvariant();
        await homeRepository.SaveChangesAsync();
        return ApiResponse<string>.Ok(home.ShareCode);
    }

    public async Task<ApiResponse<bool>> StopSharingAsync(int homeId)
    {
        var home = await OwnAsync(homeId);
        home.ShareCode = null;
        await homeRepository.SaveChangesAsync();
        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<GetSharedHomeDto>> GetSharedAsync(string code)
    {
        var home = await homeRepository.GetByShareCodeAsync(code);
        if (home is null) return ApiResponse<GetSharedHomeDto>.NotFound("Проект");

        var variants = await variantRepository.GetByHomeAsync(home.Id);
        return ApiResponse<GetSharedHomeDto>.Ok(new GetSharedHomeDto
        {
            Name = home.Name,
            Kind = home.Kind,
            AreaM2 = home.AreaM2,
            Variants = variants.Select(v => v.ToDto()).ToList()
        });
    }

    // У одного имени один голос за план, новый голос заменяет старый
    public async Task<ApiResponse<bool>> AddVoteAsync(string code, CreateVoteDto dto)
    {
        if (!await variantRepository.IsSharedAsync(dto.VariantId, code)) return ApiResponse<bool>.NotFound("План");

        var name = dto.VoterName.Trim();
        var vote = await voteRepository.GetVoteAsync(dto.VariantId, name);
        if (vote is null)
        {
            await voteRepository.AddVoteAsync(new Vote { VariantId = dto.VariantId, VoterName = name, Stars = dto.Stars, Comment = dto.Comment });
        }
        else
        {
            vote.Stars = dto.Stars;
            vote.Comment = dto.Comment;
            await voteRepository.SaveChangesAsync();
        }

        return ApiResponse<bool>.Ok(true);
    }

    public async Task<ApiResponse<List<GetVoteResultDto>>> GetVotesAsync(int homeId)
    {
        await OwnAsync(homeId);
        var variants = await variantRepository.GetWithVotesAsync(homeId);
        var results = variants.Select(v => new GetVoteResultDto
        {
            VariantId = v.Id,
            Number = v.Number,
            Votes = v.Votes.Count,
            Average = v.Votes.Count == 0 ? 0 : Math.Round(v.Votes.Average(x => x.Stars), 2),
            Comments = v.Votes.Where(x => !string.IsNullOrWhiteSpace(x.Comment)).Select(x => $"{x.VoterName}: {x.Comment}").ToList()
        });
        return ApiResponse<List<GetVoteResultDto>>.Ok(results.OrderByDescending(r => r.Average).ThenByDescending(r => r.Votes).ToList());
    }

    private async Task<Home> OwnAsync(int homeId) =>
        await homeRepository.GetHomeAsync(homeId, currentUser.UserId) ?? throw AppException.NotFound("Проект");
}
