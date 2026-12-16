using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using StockControl.API.Datos;
using StockControl.API.Utilidades;

var builder = WebApplication.CreateBuilder(args);



builder.Services.AddControllers().AddJsonOptions(opciones =>
opciones.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles);

builder.Services.AddDbContext<ApplicationDbContext>(opciones =>
    opciones.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddAutoMapper(_ => { }, typeof(Program).Assembly);
// Orígenes permitidos desde la configuración (Cors:AllowedOrigins). Nunca AllowAnyOrigin().
// EF.IsDesignTime: `dotnet ef` también ejecuta este archivo y no necesita CORS.
var origenesCors = EF.IsDesignTime ? [] : OrigenesCors.Obtener(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddCors(opciones =>
{
    opciones.AddPolicy(OrigenesCors.Politica, politica =>
    {
        politica.WithOrigins(origenesCors)
                .AllowAnyMethod()
                .AllowAnyHeader();
    });
});

// ---------- Autenticación JWT ----------
var opcionesJwt = builder.Configuration.GetSection(OpcionesJwt.Seccion).Get<OpcionesJwt>() ?? new OpcionesJwt();
// EF.IsDesignTime: `dotnet ef migrations ...` también ejecuta este archivo; ahí no hace falta la clave.
if (!EF.IsDesignTime && Encoding.UTF8.GetByteCount(opcionesJwt.Clave) < 32)
{
    // Falla al arrancar (y no en el primer login) si falta la clave o es demasiado corta para HS256.
    throw new InvalidOperationException(
        "Falta configurar Jwt:Clave (mínimo 32 caracteres). En producción usá la variable de entorno Jwt__Clave.");
}
// Fuera de Development no se acepta una clave de ejemplo: quien la conozca puede firmar tokens válidos.
if (!EF.IsDesignTime && !builder.Environment.IsDevelopment() && ClavesJwtInseguras.EsInsegura(opcionesJwt.Clave))
{
    throw new InvalidOperationException(
        "Jwt:Clave es una clave de ejemplo o ya publicada. Generá una nueva (mínimo 32 caracteres) y cargala en Jwt__Clave.");
}
builder.Services.Configure<OpcionesJwt>(builder.Configuration.GetSection(OpcionesJwt.Seccion));
builder.Services.AddSingleton<ServicioTokens>();
// Sin estado (solo lee archivos y arma planes): una sola instancia para toda la app.
builder.Services.AddSingleton<StockControl.API.Importacion.ExcelImportService>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opciones =>
    {
        // Sin esto, ASP.NET renombra "role" → "http://schemas.microsoft.com/.../role".
        opciones.MapInboundClaims = false;
        opciones.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = opcionesJwt.Emisor,
            ValidateAudience = true,
            ValidAudience = opcionesJwt.Audiencia,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(opcionesJwt.Clave)),
            NameClaimType = ServicioTokens.ClaimNombre,
            RoleClaimType = ServicioTokens.ClaimRol,
        };
        // Un usuario ELIMINADO no puede seguir usando un token emitido antes de borrarlo (los JWT viven
        // ExpiracionHoras): en cada request se confirma que el "sub" del token siga existiendo.
        // Es una búsqueda por clave primaria: no cuesta nada.
        opciones.Events = new JwtBearerEvents
        {
            OnTokenValidated = async contexto =>
            {
                var db = contexto.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
                if (contexto.Principal?.ObtenerUsuarioId() is not int id || !await db.Usuarios.AnyAsync(u => u.Id == id))
                {
                    contexto.Fail("El usuario del token ya no existe.");
                }
            },
        };
    });

builder.Services.AddAuthorization(opciones =>
{
    // Red de seguridad: cualquier endpoint SIN [Authorize]/[AllowAnonymous] explícito exige login.
    // Así un controller nuevo (ej. Cuenta Corriente en la Fase 3) nace protegido aunque te olvides el atributo.
    opciones.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
});

builder.Services.AddRateLimiter(opciones =>
{
    opciones.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    opciones.OnRejected = (contexto, token) =>
        new ValueTask(contexto.HttpContext.Response.WriteAsync(
            "Demasiados intentos de ingreso. Esperá un minuto y probá de nuevo.", token));

    opciones.AddPolicy(PoliticasRateLimit.Login, http =>
        RateLimitPartition.GetFixedWindowLimiter(
            http.Connection.RemoteIpAddress?.ToString() ?? "desconocida",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();


app.UseCors(OrigenesCors.Politica);
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

await SembradorAdmin.EjecutarAsync(app.Services);

app.Run();
