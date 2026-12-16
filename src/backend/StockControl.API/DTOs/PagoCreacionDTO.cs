using System.ComponentModel.DataAnnotations;
using StockControl.API.Entidades;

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

        // Opcional. Si viene, tiene que ser uno de MediosPago (Efectivo, Transferencia, Otro).
        [AllowedValues(null, MediosPago.Efectivo, MediosPago.Transferencia, MediosPago.Otro,
            ErrorMessage = "El medio de pago debe ser Efectivo, Transferencia u Otro.")]
        public string? MetodoPago { get; set; }
    }
}
