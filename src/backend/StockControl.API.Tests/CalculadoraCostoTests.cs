using StockControl.API.Utilidades;

namespace StockControl.API.Tests
{
    /// <summary>Tests de la fórmula de costo real de la recepción: PrecioPapel × (1 + IVA) × (1 − Descuento).</summary>
    public class CalculadoraCostoTests
    {
        // Los casos van como strings y no como números: un double como 1016.6 no es exacto al pasarlo a decimal.
        private static decimal D(string valor) => decimal.Parse(valor, System.Globalization.CultureInfo.InvariantCulture);

        [Theory]
        [InlineData("1000", "0", "0", "1000")]       // sin IVA ni descuento: el papel ES el costo
        [InlineData("1000", "21", "0", "1210")]      // solo IVA
        [InlineData("1000", "0", "10", "900")]       // solo descuento
        [InlineData("1000", "21", "10", "1089")]     // 1000 × 1,21 × 0,90
        [InlineData("1000", "10.5", "8", "1016.60")] // 1000 × 1,105 × 0,92
        [InlineData("100", "0", "100", "0")]         // descuento total
        public void CostoReal_AplicaIvaYDescuento(string papel, string iva, string descuento, string esperado)
        {
            Assert.Equal(D(esperado), CalculadoraCosto.CostoReal(D(papel), D(iva), D(descuento)));
        }

        [Fact]
        public void CostoReal_RedondeaA2Decimales_HaciaArribaEnEl5()
        {
            // 0,125 × 1,21 = 0,15125 → 0,15 ; 12,345 × 1 = 12,345 → 12,35 (no 12,34 del redondeo bancario)
            Assert.Equal(0.15m, CalculadoraCosto.CostoReal(0.125m, 21m, 0m));
            Assert.Equal(12.35m, CalculadoraCosto.CostoReal(12.345m, 0m, 0m));
        }

        [Theory]
        [InlineData(0, true)]
        [InlineData(10.5, true)]
        [InlineData(21, true)]
        [InlineData(27, false)]
        [InlineData(-21, false)]
        public void EsIvaValido_SoloAlicuotasAdmitidas(decimal iva, bool esperado)
        {
            Assert.Equal(esperado, CalculadoraCosto.EsIvaValido(iva));
        }

        [Fact]
        public void IvaSugerido_SegunComoFacturaElProveedor()
        {
            Assert.Equal(21m, CalculadoraCosto.IvaSugerido(preciosSinIva: true));
            Assert.Equal(0m, CalculadoraCosto.IvaSugerido(preciosSinIva: false));
        }
    }
}
