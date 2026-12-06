var builder = WebApplication.CreateBuilder(args);

// 1. Controllerek hozzáadása
builder.Services.AddControllers();

// 2. Swagger dokumentáció és tesztfelület
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// 3. CORS beállítása az Angular (localhost:4200) számára
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // SignalR-hez később kötelező lesz!
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// 4. CORS aktiválása (fontos a sorrend: az Authorization előtt legyen!)
app.UseCors("AllowAngular");

app.UseAuthorization();
app.MapControllers();

app.Run();