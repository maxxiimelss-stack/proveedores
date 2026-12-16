namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Reglas de unidades de medida ("kg", "caja", "atado"...), compartidas por el armado de pedidos.
    /// El frontend tiene la misma regla en utils/unidades.ts.
    /// </summary>
    public static class Unidades
    {
        /// <summary>Recorta espacios; vacío o "—" (sin unidad) pasa a null.</summary>
        public static string? Limpiar(string? unidad)
        {
            var limpia = unidad?.Trim();
            return string.IsNullOrEmpty(limpia) || limpia == "—" ? null : limpia;
        }

        /// <summary>
        /// ¿Las dos unidades miden lo mismo? Sin distinguir mayúsculas, y tomando
        /// "sin unidad" = "unidad" = "unidades" (productos que se cuentan por número suelto).
        /// Se usa para saber si cantidad × costo del producto da un estimado honesto.
        /// </summary>
        public static bool SonEquivalentes(string? a, string? b) =>
            string.Equals(Normalizar(a), Normalizar(b), StringComparison.OrdinalIgnoreCase);

        private static string Normalizar(string? unidad)
        {
            var limpia = Limpiar(unidad)?.ToLowerInvariant();
            return limpia is null or "unidad" or "unidades" or "u" ? "" : limpia;
        }
    }
}
