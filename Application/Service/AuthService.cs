using Microsoft.Extensions.Caching.Memory;
using System.Net;
using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;

namespace Application.Services;

public class AuthService(IUserRepository userRepository, IJwtTokenService jwtTokenService, ICurrentUserService currentUser, IMemoryCache cache) : IAuthService
{
    public async Task<ApiResponse<LoginResponse>> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (await userRepository.GetByEmailAsync(email) is not null) throw AppException.Conflict("Этот email уже зарегистрирован");

        // другую роль назначает только админ
        var user = new User { Id = Guid.NewGuid(), FullName = dto.FullName.Trim(), Email = email, Role = Roles.User };
        var error = await userRepository.CreateAsync(user, dto.Password);
        if (error is not null) throw AppException.Bad(error);

        return ApiResponse<LoginResponse>.Ok(CreateLogin(user));
    }

    public async Task<ApiResponse<LoginResponse>> LoginAsync(LoginDto dto)
    {
        var wrong = new AppException(HttpStatusCode.Unauthorized, "Неверный email или пароль");
        var email = dto.Email.Trim().ToLowerInvariant();
        // 5 ошибок подряд закрывают вход на 10 минут только тому, кто ошибался, а не хозяину аккаунта
        var key = $"login:{currentUser.Ip}:{email}";
        var tooMany = new AppException(HttpStatusCode.TooManyRequests, "Слишком много попыток. Повторите через 10 минут");
        if (cache.Get<int>(key) >= 5) throw tooMany;
        var user = await userRepository.GetByEmailAsync(email) ?? throw wrong;
        if (user.IsBlocked) throw new AppException(HttpStatusCode.Forbidden, "Аккаунт заблокирован администратором");
        if (await userRepository.IsLockedOutAsync(user.Id)) throw tooMany;
        if (!await userRepository.CheckPasswordAsync(user.Id, dto.Password))
        {
            cache.Set(key, cache.Get<int>(key) + 1, TimeSpan.FromMinutes(10));
            throw wrong;
        }
        cache.Remove(key);

        return ApiResponse<LoginResponse>.Ok(CreateLogin(user));
    }

    public async Task<ApiResponse<GetUserDto>> MeAsync()
    {
        var user = await userRepository.GetByIdAsync(currentUser.UserId);
        return user is null ? ApiResponse<GetUserDto>.NotFound("Пользователь") : ApiResponse<GetUserDto>.Ok(user.ToDto());
    }

    public async Task<ApiResponse<LoginResponse>> ChangePasswordAsync(ChangePasswordDto dto)
    {
        var error = await userRepository.ChangePasswordAsync(currentUser.UserId, dto.OldPassword, dto.NewPassword);
        if (error is not null) throw AppException.Bad(error);
        // старые входы закрылись, этому человеку выдаём новый
        var user = await userRepository.GetByIdAsync(currentUser.UserId) ?? throw AppException.NotFound("Пользователь");
        return ApiResponse<LoginResponse>.Ok(CreateLogin(user));
    }

    private LoginResponse CreateLogin(User user)
    {
        var (token, expiresAt) = jwtTokenService.CreateToken(user);
        return new LoginResponse { Token = token, ExpiresAt = expiresAt, User = user.ToDto() };
    }
}
