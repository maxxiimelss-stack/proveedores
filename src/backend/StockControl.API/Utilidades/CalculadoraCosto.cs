namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Costo REAL de un producto a partir del precio que figura en el remito/lista del proveedor.
    /// Lógica pura (sin base ni HTTP), testeada en StockControl.API.Tests/CalculadoraCostoTests.cs.
    ///
    /// Fórmula: CostoReal = PrecioPapel × (1 + IVA / 100) × (1 − Descuento / 100), redondeado a 2 decimales.
    /// El orden de IVA y descuento no cambia el resultado (la multiplicación es conmutativa).
    /// El frontend replica esta misma fórmula (utils/costos.ts) solo para mostrar la vista previa.
    /// </summary>
    public static class CalculadoraCosto
    {
        /// <summary>Alícuotas de IVA admitidas en la recepción (%).</summary>
        public static readonly IReadOnlyList<decimal> AlicuotasIva = [0m, 10.5m, 21m];

        /// <summary>IVA que se precarga según cómo factura el proveedor.</summary>
        public static decimal IvaSugerido(bool preciosSinIva) => preciosSinIva ? 21m : 0m;

        public static bool EsIvaValido(decimal iva) => AlicuotasIva.Contains(iva);

        public static decimal CostoReal(decimal precioPapel, decimal ivaPorcentaje, decimal descuentoPorcentaje) =>
            Redondear(precioPapel * (1 + ivaPorcentaje / 100m) * (1 - descuentoPorcentaje / 100m));

        /// <summary>
        /// Redondeo "comercial" (0,005 → 0,01). Math.Round por defecto usa el redondeo bancario
        /// (0,005 → 0,00), que no es lo que espera nadie que hace la cuenta con calculadora.
        /// </summary>
        public static decimal Redondear(decimal valor) => Math.Round(valor, 2, MidpointRounding.AwayFromZero);
    }
}
