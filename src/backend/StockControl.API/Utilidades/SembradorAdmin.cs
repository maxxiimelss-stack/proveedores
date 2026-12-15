using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.Entidades;

namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Crea el primer administrador al arrancar la API, SOLO si la tabla Usuarios está vacía
    /// y están configuradas AdminInicial:Username y AdminInicial:Password.
    /// Así no existe un endpoint público de "registro" que alguien pueda usar antes que vos.
    /// </summary>
    public static class SembradorAdmin
    {
        public static async Task EjecutarAsync(IServiceProvider servicios)
        {
            using var scope = servicios.CreateScope();
            var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
            var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(SembradorAdmin));

            var username = config["AdminInicial:Username"];
            var password = config["AdminInicial:Password"];
            if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
            {
                return;
            }

            try
            {
                var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                if (await context.Usuarios.AnyAsync())
                {
                    return; // Ya hay usuarios: no se toca nada (no pisa tu contraseña si la cambiás).
                }

                context.Usuarios.Add(new Usuario
                {
                    Username = username.Trim(),
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
                    Rol = Roles.Admin,
                });
                await context.SaveChangesAsync();
                logger.LogInformation("Usuario administrador inicial '{Username}' creado.", username);
            }
            catch (Exception ex)
            {
                // Típicamente: la migración de Usuarios todavía no se aplicó. La API sigue levantando.
                logger.LogError(ex, "No se pudo crear el administrador inicial.");
            }
        }
    }
}
