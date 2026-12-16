using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    /// <summary>
    /// Factura de un proveedor: lo que le DEBEMOS (suma al saldo de la cuenta corriente).
    /// No se borra nunca: si se cargó mal, se ANULA (queda en el historial pero no cuenta para el saldo).
    /// </summary>
    public class Factura
    {
        public int Id { get; set; }

        // Fecha del comprobante (UTC), no la de carga: permite cargar facturas atrasadas.
        public DateTime Fecha { get; set; } = DateTime.UtcNow;

        [Precision(18, 2)]
        public decimal Monto { get; set; }

        [StringLength(250)]
        public string? Descripcion { get; set; }

        // Ej: "A-0001-00012345". Opcional porque no siempre hay comprobante a mano.
        [StringLength(50)]
        public string? NumeroComprobante { get; set; }

        // Baja lógica: el historial contable no se pierde.
        public bool Anulada { get; set; }
        public DateTime? FechaAnulacion { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor { get; set; } = null!;
    }
}
