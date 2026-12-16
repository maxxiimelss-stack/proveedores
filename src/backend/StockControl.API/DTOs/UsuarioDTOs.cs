using System.ComponentModel.DataAnnotations;
using System.Text;
using StockControl.API.Utilidades;

namespace StockControl.API.DTOs
{
    /// <summary>Reglas comunes de toda contraseña NUEVA (alta de usuario y cambio de contraseña).</summary>
    public abstract class ConPasswordNuevaDTO : IValidatableObject
    {
        [Required(ErrorMessage = "Ingresá la contraseña.")]
        [StringLength(Contrasenias.MaximoBytes, MinimumLength = 6, ErrorMessage = "La contraseña debe tener entre {2} y {1} caracteres.")]
        public required string Password { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            // Una tilde o una ñ ocupan 2 bytes: 72 caracteres pueden superar los 72 bytes que mira BCrypt.
            if (Password is not null && Encoding.UTF8.GetByteCount(Password) > Contrasenias.MaximoBytes)
            {
                yield return new ValidationResult("La contraseña es demasiado larga.", [nameof(Password)]);
            }
        }
    }

    /// <summary>Body de POST /api/usuarios. No hay campo Rol: todos los usuarios son administradores.</summary>
    public class CrearUsuarioDTO : ConPasswordNuevaDTO
    {
        // Sin espacios ni símbolos raros (se tolera espacio al principio/final: el controller hace Trim).
        [Required(ErrorMessage = "Ingresá el nombre de usuario.")]
        [RegularExpression(@"^\s*[a-zA-Z0-9._-]{3,50}\s*$",
            ErrorMessage = "El usuario debe tener entre 3 y 50 caracteres, sin espacios: letras, números, punto, guion o guion bajo.")]
        public required string Username { get; set; }
    }

    /// <summary>Body de PUT /api/usuarios/{id}/password.</summary>
    public class CambiarPasswordDTO : ConPasswordNuevaDTO;
}
