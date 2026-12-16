using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    /// <summary>
    /// Nota de crédito o ajuste a nuestro favor (devolución, bonificación, error de facturación).
    /// Resta del saldo igual que un Pago, pero vive en su propia tabla para no mezclarla con
    /// salidas de plata reales: "cuánto le pagué" no debe incluir una devolución de mercadería.
    /// Igual que Factura y Pago: no se borra, se ANULA.
    /// </summary>
    public class NotaCredito
    {
        public int Id { get; set; }

        public DateTime Fecha { get; set; } = DateTime.UtcNow;

        [Precision(18, 2)]
        public decimal Monto { get; set; }

        [StringLength(250)]
        public string? Motivo { get; set; }

        [StringLength(50)]
        public string? NumeroComprobante { get; set; }

        public bool Anulada { get; set; }
        public DateTime? FechaAnulacion { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor { get; set; } = null!;
    }
}
