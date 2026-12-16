using StockControl.API.DTOs;
using StockControl.API.Entidades;
using StockControl.API.Utilidades;

namespace StockControl.API.Tests
{
    /// <summary>
    /// Tests del cálculo de saldo. Son unitarios "de verdad": no hay base de datos ni HTTP,
    /// solo objetos armados a mano que entran a CalculadoraCuentaCorriente.Calcular.
    /// Patrón AAA: Arrange (preparar), Act (ejecutar), Assert (verificar).
    /// </summary>
    public class CalculadoraCuentaCorrienteTests
    {
        private static readonly DateTime Dia1 = new(2026, 12, 1, 12, 0, 0, DateTimeKind.Utc);

        private static Proveedor CrearProveedor() => new() { Id = 1, RazonSocial = "Distribuidora Test", Telefono = "5491112345678" };

        [Fact]
        public void SinMovimientos_SaldoEsCero()
        {
            var resultado = CalculadoraCuentaCorriente.Calcular(CrearProveedor());

            Assert.Equal(0m, resultado.Saldo);
            Assert.Equal(0m, resultado.TotalFacturado);
            Assert.Equal(0m, resultado.TotalPagado);
            Assert.Empty(resultado.Movimientos);
        }

        [Fact]
        public void Saldo_EsTotalFacturadoMenosTotalPagado()
        {
            var proveedor = CrearProveedor();
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 1000m, Fecha = Dia1 });
            proveedor.Facturas.Add(new Factura { Id = 2, Monto = 500.50m, Fecha = Dia1.AddDays(2) });
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 300m, Fecha = Dia1.AddDays(1) });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(1500.50m, resultado.TotalFacturado);
            Assert.Equal(300m, resultado.TotalPagado);
            Assert.Equal(1200.50m, resultado.Saldo);
        }

        [Fact]
        public void MovimientosAnulados_NoCuentanParaElSaldo()
        {
            var proveedor = CrearProveedor();
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 1000m, Fecha = Dia1 });
            proveedor.Facturas.Add(new Factura { Id = 2, Monto = 9999m, Fecha = Dia1, Anulada = true });
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 400m, Fecha = Dia1.AddDays(1) });
            proveedor.Pagos.Add(new Pago { Id = 2, Monto = 7777m, Fecha = Dia1.AddDays(1), Anulado = true });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(600m, resultado.Saldo);
            // Los anulados igual aparecen en el historial (auditoría).
            Assert.Equal(4, resultado.Movimientos.Count);
        }

        [Fact]
        public void PagarDeMas_DejaSaldoNegativo_AFavor()
        {
            var proveedor = CrearProveedor();
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 100m, Fecha = Dia1 });
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 150m, Fecha = Dia1.AddDays(1) });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(-50m, resultado.Saldo);
        }

        [Fact]
        public void Movimientos_OrdenadosCronologicamente_ConSaldoAcumulado()
        {
            var proveedor = CrearProveedor();
            // Se agregan desordenados a propósito.
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 200m, Fecha = Dia1.AddDays(3) });
            proveedor.Facturas.Add(new Factura { Id = 2, Monto = 300m, Fecha = Dia1.AddDays(5) });
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 1000m, Fecha = Dia1 });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Collection(resultado.Movimientos,
                m => { Assert.Equal(TiposMovimiento.Factura, m.Tipo); Assert.Equal(1000m, m.SaldoAcumulado); },
                m => { Assert.Equal(TiposMovimiento.Pago, m.Tipo); Assert.Equal(800m, m.SaldoAcumulado); },
                m => { Assert.Equal(TiposMovimiento.Factura, m.Tipo); Assert.Equal(1100m, m.SaldoAcumulado); });
        }

        [Fact]
        public void MismaFecha_PrimeroLaFacturaYDespuesElPago()
        {
            var proveedor = CrearProveedor();
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 100m, Fecha = Dia1 });
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 100m, Fecha = Dia1 });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(TiposMovimiento.Factura, resultado.Movimientos[0].Tipo);
            Assert.Equal(100m, resultado.Movimientos[0].SaldoAcumulado);
            Assert.Equal(0m, resultado.Movimientos[1].SaldoAcumulado);
        }

        [Fact]
        public void MovimientoAnulado_NoCambiaElSaldoAcumulado()
        {
            var proveedor = CrearProveedor();
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 500m, Fecha = Dia1 });
            proveedor.Facturas.Add(new Factura { Id = 2, Monto = 200m, Fecha = Dia1.AddDays(1), Anulada = true });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(500m, resultado.Movimientos[1].SaldoAcumulado);
        }

        [Fact]
        public void NotaCredito_RestaDelSaldo_PeroNoCuentaComoPago()
        {
            var proveedor = CrearProveedor();
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 1000m, Fecha = Dia1 });
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 300m, Fecha = Dia1.AddDays(1) });
            proveedor.NotasCredito.Add(new NotaCredito { Id = 1, Monto = 150m, Fecha = Dia1.AddDays(2) });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(300m, resultado.TotalPagado);
            Assert.Equal(150m, resultado.TotalNotasCredito);
            Assert.Equal(550m, resultado.Saldo);
            Assert.Equal(TiposMovimiento.NotaCredito, resultado.Movimientos[2].Tipo);
            Assert.Equal(550m, resultado.Movimientos[2].SaldoAcumulado);
        }

        [Fact]
        public void NotaCreditoAnulada_NoCuentaParaElSaldo()
        {
            var proveedor = CrearProveedor();
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 1000m, Fecha = Dia1 });
            proveedor.NotasCredito.Add(new NotaCredito { Id = 1, Monto = 400m, Fecha = Dia1, Anulada = true });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(0m, resultado.TotalNotasCredito);
            Assert.Equal(1000m, resultado.Saldo);
        }

        [Fact]
        public void MismaFecha_FacturaLuegoPagoLuegoNotaCredito()
        {
            var proveedor = CrearProveedor();
            proveedor.NotasCredito.Add(new NotaCredito { Id = 1, Monto = 10m, Fecha = Dia1 });
            proveedor.Pagos.Add(new Pago { Id = 1, Monto = 90m, Fecha = Dia1 });
            proveedor.Facturas.Add(new Factura { Id = 1, Monto = 100m, Fecha = Dia1 });

            var resultado = CalculadoraCuentaCorriente.Calcular(proveedor);

            Assert.Equal(
                [TiposMovimiento.Factura, TiposMovimiento.Pago, TiposMovimiento.NotaCredito],
                resultado.Movimientos.Select(m => m.Tipo));
            Assert.Equal(0m, resultado.Saldo);
        }
    }
}
