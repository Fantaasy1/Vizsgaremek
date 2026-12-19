using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Data;

var builder = WebApplication.CreateBuilder(args);

//  Controllerek hozzáadása
builder.Services.AddControllers();

//  Swagger dokumentáció és tesztfelület
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

//  MySQL adatbázis-kapcsolat regisztrálása
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

//  CORS beállítása az Angular (localhost:4200) számára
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

//  CORS aktiválása
app.UseCors("AllowAngular");

app.UseAuthorization();
app.MapControllers();

app.Run();