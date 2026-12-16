using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Lógica de negocio PURA de la cuenta corriente: recibe datos, devuelve el resumen.
    /// No toca la base ni HTTP, por eso se puede testear con objetos armados a mano
    /// (ver StockControl.API.Tests/CalculadoraCuentaCorrienteTests.cs).
    ///
    /// Regla: Saldo = Σ facturas no anuladas − Σ pagos no anulados.
    /// No existe una columna "Saldo" en la base: si existiera, cualquier alta/anulación que se olvide
    /// de actualizarla la dejaría desincronizada. Calcularlo siempre desde los movimientos lo evita.
    /// </summary>
    public static class CalculadoraCuentaCorriente
    {
        /// <param name="proveedor">Proveedor con Facturas y Pagos ya cargados (Include).</param>
        public static CuentaCorrienteDTO Calcular(Proveedor proveedor)
        {
            var movimientos = proveedor.Facturas
                .Select(f => new MovimientoCuentaCorrienteDTO
                {
                    Id = f.Id,
                    Tipo = TiposMovimiento.Factura,
                    Fecha = f.Fecha,
                    Monto = f.Monto,
                    Descripcion = f.Descripcion,
                    Referencia = f.NumeroComprobante,
                    Anulado = f.Anulada,
                    FechaAnulacion = f.FechaAnulacion,
                })
                .Concat(proveedor.Pagos.Select(p => new MovimientoCuentaCorrienteDTO
                {
                    Id = p.Id,
                    Tipo = TiposMovimiento.Pago,
                    Fecha = p.Fecha,
                    Monto = p.Monto,
                    Descripcion = p.Observacion,
                    Referencia = p.MetodoPago,
                    Anulado = p.Anulado,
                    FechaAnulacion = p.FechaAnulacion,
                }))
                // Orden cronológico. Si dos movimientos tienen la misma fecha exacta,
                // primero la factura (la deuda nace antes de pagarse) y después por Id (orden de carga).
                .OrderBy(m => m.Fecha)
                .ThenBy(m => m.Tipo == TiposMovimiento.Factura ? 0 : 1)
                .ThenBy(m => m.Id)
                .ToList();

            // Saldo acumulado línea por línea, como en un resumen bancario.
            decimal totalFacturado = 0, totalPagado = 0;
            foreach (var movimiento in movimientos)
            {
                if (!movimiento.Anulado)
                {
                    if (movimiento.Tipo == TiposMovimiento.Factura)
                        totalFacturado += movimiento.Monto;
                    else
                        totalPagado += movimiento.Monto;
                }

                movimiento.SaldoAcumulado = totalFacturado - totalPagado;
            }

            return new CuentaCorrienteDTO
            {
                ProveedorId = proveedor.Id,
                RazonSocial = proveedor.RazonSocial,
                TotalFacturado = totalFacturado,
                TotalPagado = totalPagado,
                Saldo = totalFacturado - totalPagado,
                Movimientos = movimientos,
            };
        }
    }
}
