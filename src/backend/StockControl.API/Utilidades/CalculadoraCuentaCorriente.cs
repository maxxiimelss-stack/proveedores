using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Lógica de negocio PURA de la cuenta corriente: recibe datos, devuelve el resumen.
    /// No toca la base ni HTTP, por eso se puede testear con objetos armados a mano
    /// (ver StockControl.API.Tests/CalculadoraCuentaCorrienteTests.cs).
    ///
    /// Regla: Saldo = Σ facturas − Σ pagos − Σ notas de crédito (todos NO anulados).
    /// No existe una columna "Saldo" en la base: si existiera, cualquier alta/anulación que se olvide
    /// de actualizarla la dejaría desincronizada. Calcularlo siempre desde los movimientos lo evita.
    /// </summary>
    public static class CalculadoraCuentaCorriente
    {
        /// <param name="proveedor">Proveedor con Facturas, Pagos y NotasCredito ya cargados (Include).</param>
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
                .Concat(proveedor.NotasCredito.Select(n => new MovimientoCuentaCorrienteDTO
                {
                    Id = n.Id,
                    Tipo = TiposMovimiento.NotaCredito,
                    Fecha = n.Fecha,
                    Monto = n.Monto,
                    Descripcion = n.Motivo,
                    Referencia = n.NumeroComprobante,
                    Anulado = n.Anulada,
                    FechaAnulacion = n.FechaAnulacion,
                }))
                // Orden cronológico. Con la misma fecha exacta: primero la factura (la deuda nace antes
                // de pagarse o ajustarse), después pagos, después notas de crédito, y por último por Id.
                .OrderBy(m => m.Fecha)
                .ThenBy(m => OrdenTipo(m.Tipo))
                .ThenBy(m => m.Id)
                .ToList();

            // Saldo acumulado línea por línea, como en un resumen bancario.
            decimal totalFacturado = 0, totalPagado = 0, totalNotasCredito = 0;
            foreach (var movimiento in movimientos)
            {
                if (!movimiento.Anulado)
                {
                    switch (movimiento.Tipo)
                    {
                        case TiposMovimiento.Factura: totalFacturado += movimiento.Monto; break;
                        case TiposMovimiento.Pago: totalPagado += movimiento.Monto; break;
                        case TiposMovimiento.NotaCredito: totalNotasCredito += movimiento.Monto; break;
                    }
                }

                movimiento.SaldoAcumulado = totalFacturado - totalPagado - totalNotasCredito;
            }

            return new CuentaCorrienteDTO
            {
                ProveedorId = proveedor.Id,
                RazonSocial = proveedor.RazonSocial,
                TotalFacturado = totalFacturado,
                TotalPagado = totalPagado,
                TotalNotasCredito = totalNotasCredito,
                Saldo = totalFacturado - totalPagado - totalNotasCredito,
                Movimientos = movimientos,
            };
        }

        private static int OrdenTipo(string tipo) => tipo switch
        {
            TiposMovimiento.Factura => 0,
            TiposMovimiento.Pago => 1,
            _ => 2,
        };
    }
}
