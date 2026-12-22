using System.ComponentModel.DataAnnotations;

namespace Vizsgaremek.Api.Models;

public class RegisterDto
{
    [Required(ErrorMessage = "A teljes név megadása kötelező.")]
    [MinLength(3, ErrorMessage = "A név legalább 3 karakter legyen.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Az e-mail cím megadása kötelező.")]
    [EmailAddress(ErrorMessage = "Érvénytelen e-mail formátum.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "A jelszó megadása kötelező.")]
    [MinLength(8, ErrorMessage = "A jelszónak legalább  karakterből kell állnia.")]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string Role { get; set; } = "buyer"; // "buyer" vagy "producer"
}

public class LoginDto
{
    [Required(ErrorMessage = "Az e-mail cím kötelező.")]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "A jelszó kötelező.")]
    public string Password { get; set; } = string.Empty;
}

public class UserResponseDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Initials { get; set; } = string.Empty;

    // Bejelentkezéskor kapott JWT token
    public string? Token { get; set; }
}