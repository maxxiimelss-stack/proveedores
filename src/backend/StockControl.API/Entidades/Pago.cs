using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    /// <summary>
    /// Pago hecho a un proveedor: lo que ya le PAGAMOS (resta del saldo de la cuenta corriente).
    /// Igual que Factura: no se borra, se ANULA.
    /// </summary>
    public class Pago
    {
        public int Id { get; set; }

        // Fecha en que se hizo el pago (UTC).
        public DateTime Fecha { get; set; } = DateTime.UtcNow;

        [Precision(18, 2)]
        public decimal Monto { get; set; }

        [StringLength(250)]
        public string? Observacion { get; set; }

        // Texto libre a propósito (no enum): "Efectivo", "Transferencia", "Cheque 123"... sin migrar por cada método nuevo.
        [StringLength(50)]
        public string? MetodoPago { get; set; }

        public bool Anulado { get; set; }
        public DateTime? FechaAnulacion { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor { get; set; } = null!;
    }
}
