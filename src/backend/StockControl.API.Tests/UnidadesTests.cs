using StockControl.API.Utilidades;

namespace StockControl.API.Tests
{
    public class UnidadesTests
    {
        [Theory]
        [InlineData("kg", "kg")]
        [InlineData("KG", "kg")]
        [InlineData(" caja ", "Caja")]
        [InlineData(null, null)]
        [InlineData(null, "unidad")]   // producto "por número suelto" pedido como "unidad"
        [InlineData("", "—")]          // vacío y "sin unidad" son lo mismo
        [InlineData("unidades", null)]
        public void SonEquivalentes_True(string? a, string? b) =>
            Assert.True(Unidades.SonEquivalentes(a, b));

        [Theory]
        [InlineData("kg", "caja")]
        [InlineData("kg", null)]       // producto en kg pedido sin unidad: el estimado no sería confiable
        [InlineData(null, "pack")]
        public void SonEquivalentes_False(string? a, string? b) =>
            Assert.False(Unidades.SonEquivalentes(a, b));

        [Theory]
        [InlineData(null, null)]
        [InlineData("   ", null)]
        [InlineData("—", null)]
        [InlineData(" atado ", "atado")]
        public void Limpiar(string? entrada, string? esperado) =>
            Assert.Equal(esperado, Unidades.Limpiar(entrada));
    }
}
