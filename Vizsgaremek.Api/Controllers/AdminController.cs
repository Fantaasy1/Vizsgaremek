using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Vizsgaremek.Api.Data;
using Vizsgaremek.Api.Models;

namespace Vizsgaremek.Api.Controllers;

// Az adminisztrációs felület vezérlője
[ApiController]
[Route("api/admin")]
// Csak admin jogosultsággal érhető el
[Authorize(Roles = "admin")]
public class AdminController : ControllerBase
{
    // Az adatbázis eléréséhez szükséges változó
    private readonly AppDbContext _context;

    // Konstruktor, amely megkapja az adatbázis-kapcsolatot
    public AdminController(AppDbContext context)
    {
        _context = context;
    }

    // FELHASZNÁLÓK KEZELÉSE

    // Összes felhasználó lekérdezése
    // GET: api/admin/users
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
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
        var currentUserId =
            User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value;

        // Csak ismert azonosítóval és másik fióknál engedjük
        // a módosítást
        return int.TryParse(currentUserId, out int adminId)
            && adminId != id;
    }

    //AUKCIÓK KEZELÉSE

    // Az összes nem törölt aukció lekérdezése
    [HttpGet("auctions")]
    public async Task<IActionResult> GetAuctions()
    {
        // Aktuális időpont
        DateTime now = DateTime.UtcNow;

        // Aukciók lekérése az adatbázisból
        var auctions = await _context.Auctions

            // Rendezés azonosító alapján
            .OrderBy(a => a.Id)

            // Megjelenítéshez szükséges adatok
            .Select(a => new
            {
                a.Id,
                a.Title,
                a.ProducerName,
                a.Description,
                a.Category,
                a.ImageUrl,
                a.StartingPrice,
                a.CurrentPrice,
                a.BidCount,
                a.StartTime,
                a.EndTime,

                // Állapot meghatározása időpont alapján
                Status = a.EndTime <= now ? "Lezárt" :
                         a.StartTime > now ? "Hamarosan" :
                         "Aktív"
            })
            .ToListAsync();

        // Aukciók visszaküldése
        return Ok(auctions);
    }

    // Aukció törlése azonosító alapján
    [HttpDelete("auctions/{id:int}")]
    public async Task<IActionResult> DeleteAuction(int id)
    {
        // A törölni kívánt aukció megkeresése
        var auction = await _context.Auctions
            .FirstOrDefaultAsync(a => a.Id == id);

        // Ellenőrizzük, hogy létezik-e
        if (auction == null)
        {
            return NotFound("Az aukció nem található.");
        }

        // Az aukció törölt állapotba kerül a hozzá tartozó licitek megmaradnak
        auction.IsCancelled = true;

        // Változtatás mentése az adatbázisba
        await _context.SaveChangesAsync();

        // Sikeres törlés
        return NoContent();
    }

    // KATEGÓRIÁK KEZELÉSE

    // Meglévő kategóriák lekérdezése
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        // Kategóriák lekérése az adatbázisból
        var categories = await _context.Categories
            .OrderBy(c => c.Id)
            .ToListAsync();

        // Kategóriák visszaküldése a frontendnek
        return Ok(categories);
    }

    // Új kategória hozzáadása
    [HttpPost("categories")]
    public async Task<IActionResult> AddCategory(
        [FromBody] string name)
    {
        // Új kategória létrehozása
        var category = new Category
        {
            Name = name
        };

        // Kategória hozzáadása az adatbázishoz
        _context.Categories.Add(category);

        // Változtatások mentése
        await _context.SaveChangesAsync();

        // Az új kategória visszaküldése
        return Ok(category);
    }

    // STATISZTIKÁK

    // Adminfelület statisztikáinak lekérése
    [HttpGet("statistics")]
    public async Task<IActionResult> GetStatistics()
    {
        // Aktuális időpont
        DateTime now = DateTime.UtcNow;

        // Összes felhasználó megszámolása
        int totalUsers = await _context.Users.CountAsync();

        // Azok az aukciók, amelyek már elkezdődtek és még nem jártak le
        int activeAuctions = await _context.Auctions
            .CountAsync(a => a.StartTime <= now && a.EndTime > now);

        // Magyar időzóna meghatározása
        var timeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Budapest");

        // Mai dátum meghatározása magyar idő szerint
        DateTime today = TimeZoneInfo.ConvertTimeFromUtc(now, timeZone).Date;

        // A mai és a holnapi nap kezdete UTC idő szerint
        DateTime startOfDay = TimeZoneInfo.ConvertTimeToUtc(today, timeZone);
        DateTime endOfDay = TimeZoneInfo.ConvertTimeToUtc(today.AddDays(1), timeZone);

        // Mai napon leadott licitek megszámolása
        int todayBids = await _context.Bids
            .CountAsync(b => b.CreatedAt >= startOfDay && b.CreatedAt < endOfDay);

        // Statisztikák visszaküldése a frontendnek
        return Ok(new
        {
            TotalUsers = totalUsers,
            ActiveAuctions = activeAuctions,
            TodayBids = todayBids
        });
    }
}