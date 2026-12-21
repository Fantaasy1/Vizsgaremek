namespace Vizsgaremek.Api.Models;

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "buyer"; 
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // A felhasználó felfüggesztésének állapota
    // false = aktív
    // true = felfüggesztett
    public bool IsSuspended { get; set; } = false;
}