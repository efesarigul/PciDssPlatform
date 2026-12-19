using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PciDss.Business.Services;
using PciDss.DataAccess;

var builder = WebApplication.CreateBuilder(args);
var cfg = builder.Configuration;

// Bulut ortamları (Render, Hugging Face Spaces, Railway vb.) dinlenecek portu PORT ortam değişkeniyle verir
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

var dbProvider = cfg["Database:Provider"] ?? "SqlServer";
var connStr = cfg.GetConnectionString("Default")!;
if (dbProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
{
    var csb = new SqliteConnectionStringBuilder(connStr);
    var dir = Path.GetDirectoryName(csb.DataSource);
    if (!string.IsNullOrWhiteSpace(dir)) Directory.CreateDirectory(dir);
    builder.Services.AddDbContext<AppDbContext>(o => o.UseSqlite(connStr));
}
else
{
    builder.Services.AddDbContext<AppDbContext>(o => o.UseSqlServer(connStr));
}

builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IScopeService, ScopeService>();
builder.Services.AddScoped<ISurveyService, SurveyService>();
builder.Services.AddScoped<IFileService, FileService>();
builder.Services.AddScoped<IGapService, GapService>();
builder.Services.AddScoped<IDemoService, DemoService>();
builder.Services.AddScoped<IAuditorAccessService, AuditorAccessService>();
builder.Services.AddScoped<IAuditService, AuditService>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o => o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidateAudience = true, ValidateLifetime = true, ValidateIssuerSigningKey = true,
        ValidIssuer = cfg["Jwt:Issuer"], ValidAudience = cfg["Jwt:Issuer"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!))
    });
builder.Services.AddAuthorization();

var allowedOrigins = cfg["Cors:AllowedOrigins"]?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    ?? ["http://localhost:5173"];
builder.Services.AddCors(o => o.AddPolicy("spa", p =>
    p.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Veritabanı yoksa oluşturur: SQLite'ta EnsureCreated (seed verileri dahil), SQL Server'da bekleyen migration'lar uygulanır
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsSqlite())
        db.Database.EnsureCreated();
    else
        db.Database.Migrate();
}

// BusinessException -> 400
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (BusinessException ex)
    {
        ctx.Response.StatusCode = 400;
        await ctx.Response.WriteAsJsonAsync(new { error = ex.Message });
    }
});

if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }

var hasSpa = Directory.Exists(Path.Combine(app.Environment.ContentRootPath, "wwwroot"));
if (hasSpa)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}

app.UseCors("spa");
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapControllers();
if (hasSpa)
    app.MapFallbackToFile("index.html");
app.Run();
