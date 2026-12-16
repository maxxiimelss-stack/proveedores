namespace StockControl.API.DTOs
{
    /// <summary>
    /// Respuesta de GET /api/proveedores/{proveedorId}/cuenta-corriente: resumen + historial completo.
    /// Todos los totales se calculan al momento (CalculadoraCuentaCorriente), no se leen de ninguna columna.
    /// </summary>
    public class CuentaCorrienteDTO
    {
        public int ProveedorId { get; set; }
        public string RazonSocial { get; set; } = null!;

        /// <summary>Suma de facturas NO anuladas.</summary>
        public decimal TotalFacturado { get; set; }

        /// <summary>Suma de pagos NO anulados.</summary>
        public decimal TotalPagado { get; set; }

        /// <summary>TotalFacturado - TotalPagado. Positivo = le debemos; negativo = saldo a nuestro favor.</summary>
        public decimal Saldo { get; set; }

        /// <summary>Facturas y pagos mezclados, del más antiguo al más reciente.</summary>
        public List<MovimientoCuentaCorrienteDTO> Movimientos { get; set; } = [];
    }

    /// <summary>
    /// Una línea del historial: una factura o un pago "aplanados" a la misma forma,
    /// como en un resumen bancario.
    /// </summary>
    public class MovimientoCuentaCorrienteDTO
    {
        /// <summary>Id de la Factura o del Pago (según Tipo). Dos movimientos de distinto tipo pueden repetir Id.</summary>
        public int Id { get; set; }

        /// <summary>"Factura" o "Pago" (ver TiposMovimiento).</summary>
        public string Tipo { get; set; } = null!;

        public DateTime Fecha { get; set; }
        public decimal Monto { get; set; }

        /// <summary>Descripción de la factura u observación del pago.</summary>
        public string? Descripcion { get; set; }

        /// <summary>Número de comprobante (factura) o método de pago (pago).</summary>
        public string? Referencia { get; set; }

        public bool Anulado { get; set; }
        public DateTime? FechaAnulacion { get; set; }

        /// <summary>Saldo de la cuenta inmediatamente DESPUÉS de este movimiento. Un anulado no lo modifica.</summary>
        public decimal SaldoAcumulado { get; set; }
    }

    /// <summary>Valores posibles de MovimientoCuentaCorrienteDTO.Tipo. Strings para que el JSON sea legible.</summary>
    public static class TiposMovimiento
    {
        public const string Factura = "Factura";
        public const string Pago = "Pago";
    }
}
