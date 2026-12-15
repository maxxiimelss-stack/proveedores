namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Sección "Jwt" de appsettings.json. En producción, la Clave va como variable de entorno
    /// (Jwt__Clave: el doble guion bajo equivale al ":" de la jerarquía de configuración).
    /// </summary>
    public class OpcionesJwt
    {
        public const string Seccion = "Jwt";

        /// <summary>Clave HMAC-SHA256. Mínimo 32 caracteres (256 bits).</summary>
        public string Clave { get; set; } = "";
        public string Emisor { get; set; } = "StockControl.API";
        public string Audiencia { get; set; } = "StockControl.Frontend";
        public int ExpiracionHoras { get; set; } = 12;
    }
}
