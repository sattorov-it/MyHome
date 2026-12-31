using System.Net;
using Application.DTOs;
using Application.Interfaces;
using Application.Responses;
using Application.Exceptions;
using Application.Mappers;
using Domain.Interfaces;
using Domain.Models;

namespace Application.Services;

public class AuthService(IUserRepository userRepository, IJwtTokenService jwtTokenService, ICurrentUserService currentUser) : IAuthService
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
        var user = await userRepository.GetByEmailAsync(dto.Email.Trim().ToLowerInvariant()) ?? throw wrong;
        if (user.IsBlocked) throw new AppException(HttpStatusCode.Forbidden, "Аккаунт заблокирован администратором");
        if (await userRepository.IsLockedOutAsync(user.Id)) throw new AppException(HttpStatusCode.TooManyRequests, "Слишком много попыток. Повторите через 10 минут");
        if (!await userRepository.CheckPasswordAsync(user.Id, dto.Password)) throw wrong;

        return ApiResponse<LoginResponse>.Ok(CreateLogin(user));
    }

    public async Task<ApiResponse<GetUserDto>> MeAsync()
    {
        var user = await userRepository.GetByIdAsync(currentUser.UserId);
        return user is null ? ApiResponse<GetUserDto>.NotFound("Пользователь") : ApiResponse<GetUserDto>.Ok(user.ToDto());
    }

    public async Task<ApiResponse<bool>> ChangePasswordAsync(ChangePasswordDto dto)
    {
        var error = await userRepository.ChangePasswordAsync(currentUser.UserId, dto.OldPassword, dto.NewPassword);
        if (error is not null) throw AppException.Bad(error);
        return ApiResponse<bool>.Ok(true);
    }

    private LoginResponse CreateLogin(User user)
    {
        var (token, expiresAt) = jwtTokenService.CreateToken(user);
        return new LoginResponse { Token = token, ExpiresAt = expiresAt, User = user.ToDto() };
    }
}
