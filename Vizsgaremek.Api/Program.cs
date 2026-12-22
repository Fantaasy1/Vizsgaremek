using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Data;
using Vizsgaremek.Api.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;

var builder = WebApplication.CreateBuilder(args);

// Controllerek hozzáadása
builder.Services.AddControllers();

// Swagger dokumentáció és tesztfelület
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// MySQL adatbázis-kapcsolat regisztrálása
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

// JWT titkos kulcs beolvasása
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Hiányzik a JWT titkos kulcs.");

// JWT hitelesítés beállítása
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // A token ellenőrzésének beállításai
        options.TokenValidationParameters = new TokenValidationParameters
        {
            // A token kibocsátójának ellenőrzése
            ValidateIssuer = true,
            ValidIssuer = "Vizsgaremek.Api",

            // A token címzettjének ellenőrzése
            ValidateAudience = true,
            ValidAudience = "Vizsgaremek.App",

            // A token lejárati idejének ellenőrzése
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,

            // A token aláírásának ellenőrzése
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Convert.FromBase64String(jwtKey)
            ),

            // A felhasználó szerepkörének azonosítása
            RoleClaimType = ClaimTypes.Role
        };

        // Érvényes token esetén ellenőrizzük az aktuális jogosultságot
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                // A tokenben található felhasználói azonosító
                var id = context.Principal?
                    .FindFirst(ClaimTypes.NameIdentifier)?.Value;

                if (!int.TryParse(id, out int userId))
                {
                    context.Fail("Érvénytelen felhasználó.");
                    return;
                }

                // Adatbázis elérése
                var db = context.HttpContext.RequestServices
                    .GetRequiredService<AppDbContext>();

                // Felhasználó aktuális adatainak lekérése
                var user = await db.Users.FindAsync(userId);

                // A felfüggesztés és a szerepkör változása a már bejelentkezett felhasználóra is érvényes
                if (user == null || user.IsSuspended ||
                    !context.Principal!.IsInRole(user.Role))
                {
                    context.Fail("Érvénytelen jogosultság.");
                }
            }
        };
    });

// Jogosultságkezelés hozzáadása
builder.Services.AddAuthorization();

// CORS beállítása az Angular (localhost:4200) számára
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// CORS aktiválása
app.UseCors("AllowAngular");

// Bejelentkezett felhasználó azonosítása
app.UseAuthentication();

app.UseAuthorization();
app.MapControllers();

// Migrációk alkalmazása és az Angular katalógushoz igazított alapadatok feltöltése
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();

    var producer = db.Users.FirstOrDefault();
    if (producer is null)
    {
        producer = new User
        {
            Email = "kovacs@example.local",
            PasswordHash = "seed-placeholder",
            Role = "producer"
        };
        db.Users.Add(producer);
        db.SaveChanges();
    }

    // A törölt aukciókat is figyelembe vesszük az ellenőrzésnél
    // Így nem jönnek létre újra a törölt mintaaukciók
    if (!db.Auctions.IgnoreQueryFilters().Any())
    {
        var now = DateTime.UtcNow;
        db.Auctions.AddRange(
            new Auction
            {
                Title = "Fél mangalica húscsomag (kb. 35-40 kg) – Novemberi vágás",
                Category = "Húskészítmények (Mangalica)",
                ProducerName = "Kovács Gazdaság – Pécs",
                ImageUrl = "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80",
                StartingPrice = 70000,
                CurrentPrice = 70000,
                BidCount = 0,
                StartTime = now,
                EndTime = now.AddMinutes(10),
                ProducerId = producer.Id
            },
            new Auction
            {
                Title = "6 hónapos érlelt juhsajt és gomolya válogatás (4,5 kg)",
                Category = "Tejtermékek",
                ProducerName = "Bükk-aljai Sajtműhely – Eger",
                ImageUrl = "https://images.unsplash.com/photo-1452195100486-9cc805987862?auto=format&fit=crop&w=900&q=80",
                StartingPrice = 35000,
                CurrentPrice = 35000,
                BidCount = 0,
                StartTime = now,
                EndTime = now.AddHours(6).AddMinutes(41),
                ProducerId = producer.Id
            },
            new Auction
            {
                Title = "12 üveges Hársméz 1000g/db",
                Category = "Méz",
                ProducerName = "Méhesvölgy Családi Gazdaság – Gödöllő",
                ImageUrl = "Images/HarsfaMez.jpeg",
                StartingPrice = 2500,
                CurrentPrice = 2500,
                BidCount = 0,
                StartTime = now,
                EndTime = now.AddDays(1).AddHours(9).AddMinutes(12),
                ProducerId = producer.Id
            },
            new Auction
            {
                Title = "Hazai Pálinka /liter",
                Category = "Hazai Pálinka Válogatás",
                ProducerName = "Kis- és Nagy Főzde – Budapest",
                ImageUrl = "Images/HaziPalinka.jpeg",
                StartingPrice = 12000,
                CurrentPrice = 12000,
                BidCount = 0,
                StartTime = now,
                EndTime = now.AddHours(18).AddMinutes(5),
                ProducerId = producer.Id
            }
        );
        db.SaveChanges();
    }

    // Aukciókhoz tartozó kategóriák lekérése
    var categories = db.Auctions

        // Csak az a kategória kerül be ami még nincs az adatbázisban
        .Where(a => !db.Categories.Any(c => c.Name == a.Category))

        // Kategórianevek kiválasztása
        .Select(a => a.Category)

        // Azonos kategóriák csak egyszer szerepeljenek
        .Distinct()
        .ToList();

    // Végigmegyünk a hiányzó kategóriákon
    foreach (var categoryName in categories)
    {
        // Új kategória hozzáadása
        db.Categories.Add(new Category
        {
            Name = categoryName
        });
    }

    // Kategóriák mentése az adatbázisba
    db.SaveChanges();
}

app.Run();