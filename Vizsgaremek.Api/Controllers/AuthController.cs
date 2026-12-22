using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Data;
using Vizsgaremek.Api.Models;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace Vizsgaremek.Api.Controllers;

[ApiController]
[Route("api/[controller]")] // Ez adja az /api/auth útvonalat
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;

    // Beállítások elérése a JWT kulcshoz
    private readonly IConfiguration _configuration;

    public AuthController(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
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

        // Felfüggesztett felhasználó nem jelentkezhet be
        if (user.IsSuspended)
        {
            return StatusCode(403, new { message = "A fiókod fel van függesztve." });
        }

        // Felhasználó adatainak összeállítása
        var response = MapToResponse(user);

        // JWT token létrehozása
        response.Token = GenerateToken(user);

        // Felhasználó adatainak és tokenjének visszaküldése
        return Ok(response);
    }

    // JWT token létrehozása
    private string GenerateToken(User user)
    {
        // A tokenben tárolt felhasználói adatok
        var claims = new[]
        {
            // Felhasználó azonosítója
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),

            // Felhasználó szerepköre
            new Claim(ClaimTypes.Role, user.Role)
        };

        // A korábban létrehozott titkos kulcs beolvasása
        var key = new SymmetricSecurityKey(
            Convert.FromBase64String(_configuration["Jwt:Key"]!)
        );

        // A token aláírásához használt kulcs és algoritmus
        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        // Token összeállítása
        var token = new JwtSecurityToken(
            issuer: "Vizsgaremek.Api",
            audience: "Vizsgaremek.App",
            claims: claims,

            // A token 2 óráig érvényes
            expires: DateTime.UtcNow.AddHours(2),

            signingCredentials: credentials
        );

        // Token átalakítása szöveggé
        return new JwtSecurityTokenHandler().WriteToken(token);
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