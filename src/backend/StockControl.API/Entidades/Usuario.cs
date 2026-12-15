using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    // Índice único: dos usuarios no pueden compartir Username (lo garantiza la base, no solo el código).
    [Index(nameof(Username), IsUnique = true)]
    public class Usuario
    {
        public int Id { get; set; }

        [Required]
        [StringLength(50)]
        public required string Username { get; set; }

        // Hash BCrypt (60 caracteres). Nunca se guarda ni se devuelve la contraseña en texto plano.
        [Required]
        [StringLength(100)]
        public required string PasswordHash { get; set; }

        [Required]
        [StringLength(20)]
        public string Rol { get; set; } = Roles.Admin;
    }

    /// <summary>Roles conocidos. Constantes para usarlas en [Authorize(Roles = Roles.Admin)].</summary>
    public static class Roles
    {
        public const string Admin = "Admin";
        public const string Usuario = "Usuario";
    }
}
