using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Data;
using Vizsgaremek.Api.Models;

namespace Vizsgaremek.Api.Controllers;

[ApiController]
[Route("api/[controller]")] // Ez adja az /api/auth útvonalat
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;

    public AuthController(AppDbContext context)
    {
        _context = context;
    }

    // POST: api/auth/register
    [HttpPost("register")]
    public async Task<ActionResult<UserResponseDto>> Register(RegisterDto dto)
    {
        var normalizedEmail = dto.Email.Trim().ToLower();

        // Ellenőrizzük, létezik-e már ilyen e-mail cím
        if (await _context.Users.AnyAsync(u => u.Email == normalizedEmail))
        {
            return BadRequest(new { message = "Ezzel az e-mail címmel már regisztráltak." });
        }

        // Csak 'buyer' vagy 'producer' szerepkört engedünk
        var role = dto.Role == "producer" ? "producer" : "buyer";

        var user = new User
        {
            FullName = dto.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = role
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(Register), MapToResponse(user));
    }

    // POST: api/auth/login
    [HttpPost("login")]
    public async Task<ActionResult<UserResponseDto>> Login(LoginDto dto)
    {
        var normalizedEmail = dto.Email.Trim().ToLower();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);

        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "Hibás e-mail cím vagy jelszó." });
        }

        return Ok(MapToResponse(user));
    }

    // Biztonságos válasz összeállítása (jelszó nélkül, monogrammal)
    private static UserResponseDto MapToResponse(User user)
    {
        var parts = user.FullName.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var initials = parts.Length >= 2
            ? $"{parts[0][0]}{parts[1][0]}".ToUpper()
            : user.FullName.Length >= 2 ? user.FullName[..2].ToUpper() : "U";

        return new UserResponseDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            Initials = initials
        };
    }
}