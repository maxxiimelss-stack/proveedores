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

        // Los tres son nullable para que un PUT que no los envía no los pise (a false / 0).
        public bool? EsContraBoleta { get; set; }

        [Range(typeof(decimal), "0", "100", ParseLimitsInInvariantCulture = true, ErrorMessage = "El descuento habitual debe estar entre {1} y {2} %.")]
        public decimal? DescuentoHabitual { get; set; }

        public bool? PreciosSinIva { get; set; }
    }
}
