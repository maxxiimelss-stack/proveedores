using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    public class ProveedorCreacionDTO
    {
        [Required(ErrorMessage = "El campo {0} es requerido.")]
        [StringLength(150, ErrorMessage = "El campo {0} debe tener {1} caracteres o menos")]
        public required string RazonSocial { get; set; }

        [Required(ErrorMessage = "El campo {0} es requerido.")]
        [RegularExpression(@"^[1-9]\d{9,14}$",
            ErrorMessage = "El teléfono debe tener solo dígitos e incluir el código de país (ej: 5491112345678).")]
        public required string Telefono { get; set; }

        // Nullable para que un PUT que no lo envía no lo pise a false.
        public bool? EsContraBoleta { get; set; }
    }
}
