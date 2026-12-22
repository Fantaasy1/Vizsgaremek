namespace Vizsgaremek.Api.Models;

// Kategóriák osztály
public class Category
{
    // Kategória azonosítója
    public int Id { get; set; }

    // Kategória neve
    public string Name { get; set; } = string.Empty;

    // Kategória leírása
    public string? Description { get; set; }
}