using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    /// <summary>Body de POST /api/proveedores/{proveedorId}/cuenta-corriente/notas-credito.</summary>
    public class NotaCreditoCreacionDTO
    {
        [Range(0.01, double.MaxValue, ErrorMessage = "El monto debe ser mayor a 0.")]
        public decimal Monto { get; set; }

        // Opcional: si no viene, se usa DateTime.UtcNow.
        public DateTime? Fecha { get; set; }

        [StringLength(250, ErrorMessage = "El motivo debe tener {1} caracteres o menos.")]
        public string? Motivo { get; set; }

        [StringLength(50, ErrorMessage = "El número de comprobante debe tener {1} caracteres o menos.")]
        public string? NumeroComprobante { get; set; }
    }
}
