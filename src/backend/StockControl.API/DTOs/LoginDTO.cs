using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    public class LoginDTO
    {
        [Required(ErrorMessage = "Ingresá el usuario.")]
        [StringLength(50)]
        public string Username { get; set; } = "";

        [Required(ErrorMessage = "Ingresá la contraseña.")]
        [StringLength(100)]
        public string Password { get; set; } = "";
    }
}
