using System.ComponentModel.DataAnnotations;
using StockControl.API.Entidades;

namespace StockControl.API.DTOs
{
    public class UsuarioCreacionDTO
    {
        [Required(ErrorMessage = "El campo {0} es requerido.")]
        [RegularExpression(@"^[a-zA-Z0-9._-]{3,50}$",
            ErrorMessage = "El usuario debe tener entre 3 y 50 caracteres: letras, números, punto, guion o guion bajo.")]
        public required string Username { get; set; }

        [Required(ErrorMessage = "El campo {0} es requerido.")]
        [StringLength(100, MinimumLength = 8, ErrorMessage = "La contraseña debe tener entre {2} y {1} caracteres.")]
        public required string Password { get; set; }

        [AllowedValues(Roles.Admin, Roles.Usuario, ErrorMessage = "Rol inválido.")]
        public string Rol { get; set; } = Roles.Usuario;
    }
}
