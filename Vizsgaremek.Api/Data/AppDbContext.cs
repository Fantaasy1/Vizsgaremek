using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Models;

namespace Vizsgaremek.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Auction> Auctions => Set<Auction>();
    public DbSet<Bid> Bids => Set<Bid>();
    public DbSet<Category> Categories => Set<Category>();


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

         // A törölt aukciók kiszűrése
        modelBuilder.Entity<Auction>()
            .HasQueryFilter(a => !a.IsCancelled);

        // A törölt aukciókhoz tartozó licitek kiszűrése az adatbázisban továbbra is megmaradnak
        modelBuilder.Entity<Bid>()
            .HasQueryFilter(b => !b.Auction!.IsCancelled);

        // Két felhasználó ne regisztrálhasson ugyanazzal az e-mail címmel
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();
    }
}