using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Vizsgaremek.Api.Data;

namespace Vizsgaremek.Api.Controllers;

// Az adminisztrációs felület vezérlője
[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    // Az adatbázis eléréséhez szükséges változó
    private readonly AppDbContext _context;

    // Konstruktor, amely megkapja az adatbázis-kapcsolatot
    public AdminController(AppDbContext context)
    {
        _context = context;
    }

    // Összes felhasználó lekérdezése
    // GET: api/admin/users
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        // Bejelentkezés ellenőrzése
        if (User.Identity?.IsAuthenticated != true)
        {
            return Unauthorized();
        }

        // Admin jogosultság ellenőrzése
        if (!User.IsInRole("admin"))
        {
            return StatusCode(403);
        }

        // Felhasználók lekérése az adatbázisból
        var users = await _context.Users

            // Rendezés azonosító szerint
            .OrderBy(u => u.Id)

            // Csak a szükséges adatok kiválasztása
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Role,
                u.IsSuspended
            })

            // Lista létrehozása
            .ToListAsync();

        // Felhasználók visszaküldése
        return Ok(users);
    }

    // Felhasználó szerepkörének módosítása
    // PUT: api/admin/users/3/role
    [HttpPut("users/{id}/role")]
    public async Task<IActionResult> ChangeRole(
        int id, [FromBody] string role)
    {
        // Bejelentkezés ellenőrzése
        if (User.Identity?.IsAuthenticated != true)
        {
            return Unauthorized();
        }

        // Csak admin módosíthat szerepkört
        if (!User.IsInRole("admin"))
        {
            return StatusCode(403);
        }

        // A saját adminfiók módosításának megakadályozása
        if (!CanModifyUser(id))
        {
            return StatusCode(403);
        }

        // Felhasználó keresése azonosító alapján
        var user = await _context.Users.FindAsync(id);

        // Ha nincs ilyen felhasználó
        if (user == null)
        {
            return NotFound("A felhasználó nem található.");
        }

        // Csak létező szerepköröket fogadunk el
        if (role != "buyer" &&
            role != "producer" &&
            role != "admin")
        {
            return BadRequest("Érvénytelen szerepkör.");
        }

        // Az új szerepkör beállítása
        user.Role = role;

        // Változtatások mentése az adatbázisba
        await _context.SaveChangesAsync();

        // Sikeres módosítás
        return Ok();
    }

    // Felhasználó felfüggesztése vagy aktiválása
    // PUT: api/admin/users/3/suspension
    [HttpPut("users/{id}/suspension")]
    public async Task<IActionResult> ChangeSuspension(
        int id, [FromBody] bool isSuspended)
    {
        // Bejelentkezés ellenőrzése
        if (User.Identity?.IsAuthenticated != true)
        {
            return Unauthorized();
        }

        // Csak admin módosíthatja az állapotot
        if (!User.IsInRole("admin"))
        {
            return StatusCode(403);
        }

        // Az admin saját magát nem függesztheti fel
        if (!CanModifyUser(id))
        {
            return StatusCode(403);
        }

        // Felhasználó keresése azonosító alapján
        var user = await _context.Users.FindAsync(id);

        // Ha nincs ilyen felhasználó
        if (user == null)
        {
            return NotFound("A felhasználó nem található.");
        }

        // A felhasználó állapotának módosítása
        // true = felfüggesztett
        // false = aktív
        user.IsSuspended = isSuspended;

        // Változtatások mentése az adatbázisba
        await _context.SaveChangesAsync();

        // Sikeres módosítás
        return Ok();
    }

    // Ellenőrizzük, hogy az admin másik fiókot módosít-e
    private bool CanModifyUser(int id)
    {
        // A bejelentkezett felhasználó azonosítójának lekérése
        var currentUserId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value;

        // Csak ismert azonosítóval és másik fióknál engedjük
        // a módosítást
        return int.TryParse(currentUserId, out int adminId)
            && adminId != id;
    }
}