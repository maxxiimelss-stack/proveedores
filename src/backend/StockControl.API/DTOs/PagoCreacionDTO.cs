using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    /// <summary>Body de POST /api/proveedores/{proveedorId}/cuenta-corriente/pagos.</summary>
    public class PagoCreacionDTO
    {
        [Range(0.01, double.MaxValue, ErrorMessage = "El monto debe ser mayor a 0.")]
        public decimal Monto { get; set; }

        // Opcional: si no viene, se usa DateTime.UtcNow.
        public DateTime? Fecha { get; set; }

        [StringLength(250, ErrorMessage = "La observación debe tener {1} caracteres o menos.")]
        public string? Observacion { get; set; }

        [StringLength(50, ErrorMessage = "El método de pago debe tener {1} caracteres o menos.")]
        public string? MetodoPago { get; set; }
    }
}
