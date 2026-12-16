using System.Security.Cryptography;
using System.Text;

namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Claves JWT que NO pueden usarse en producción: los placeholders del appsettings.example.json y
    /// claves que alguna vez quedaron publicadas en el repositorio. Se guarda solo su SHA-256, no la clave.
    /// </summary>
    public static class ClavesJwtInseguras
    {
        private static readonly HashSet<string> HashesPublicados =
        [
            // Clave que figuró en appsettings.example.json (historial público de GitHub).
            "51a54909c882",
        ];

        public static bool EsInsegura(string clave)
        {
            if (clave.Contains("CAMBIAR", StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }

            var hash = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(clave)));
            return HashesPublicados.Any(h => hash.StartsWith(h, StringComparison.Ordinal));
        }
    }
}
