using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    public class PedidoCreacionDTO
    {
        [Range(0.01, double.MaxValue, ErrorMessage = "El monto debe ser mayor a 0.")]
        public decimal MontoTotal { get; set; }

        [Required]
        public int ProveedorId { get; set; }

        // Opcional: si no viene, en el alta se usa DateTime.UtcNow y en la edición se conserva la fecha actual.
        public DateTime? Fecha { get; set; }
    }
}
