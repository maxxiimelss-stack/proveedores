using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace StockControl.API.Importacion
{
    /// <summary>
    /// Normaliza textos para COMPARARLOS, no para mostrarlos: "  Distribuidora  Carlitos SA " y
    /// "distribuidora carlitos sa" tienen la misma clave. Así el importador encuentra el proveedor
    /// o el producto aunque en el Excel esté escrito con otras mayúsculas, tildes o espacios.
    /// </summary>
    public static partial class TextoClave
    {
        /// <summary>Clave de un nombre: sin tildes, en minúsculas y con los espacios colapsados.</summary>
        public static string Nombre(string? texto) => Espacios().Replace(SinTildes(texto ?? "").ToLowerInvariant(), " ").Trim();

        /// <summary>Clave de un encabezado: además saca todo lo que no sea letra o número. "COSTO ($)" → "costo".</summary>
        public static string Encabezado(string? texto) => NoAlfanumerico().Replace(Nombre(texto), "");

        /// <summary>Texto para GUARDAR: recortado y con los espacios dobles colapsados (respeta mayúsculas y tildes).</summary>
        public static string Limpio(string? texto) => Espacios().Replace(texto ?? "", " ").Trim();

        /// <summary>"Lácteos" → "Lacteos". Descompone cada letra (á = a + ´) y descarta las marcas.</summary>
        private static string SinTildes(string texto)
        {
            var descompuesto = texto.Normalize(NormalizationForm.FormD);
            var resultado = new StringBuilder(descompuesto.Length);
            foreach (var c in descompuesto)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                {
                    resultado.Append(c);
                }
            }
            return resultado.ToString().Normalize(NormalizationForm.FormC);
        }

        [GeneratedRegex(@"\s+")]
        private static partial Regex Espacios();

        [GeneratedRegex(@"[^a-z0-9]")]
        private static partial Regex NoAlfanumerico();
    }
}
