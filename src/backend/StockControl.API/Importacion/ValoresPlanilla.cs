using System.Globalization;
using System.Text.RegularExpressions;

namespace StockControl.API.Importacion
{
    /// <summary>Convierte celdas a números y sí/no, tolerando cómo escribe la gente en un Excel argentino.</summary>
    public static partial class ValoresPlanilla
    {
        /// <summary>
        /// Número desde una celda. Si en el Excel era numérica se usa tal cual (exacta). Si es texto acepta
        /// "$ 9.356,80", "9356,8", "9356.8" y "1.500" (miles). Vacía = null. Inválida = false en <paramref name="valido"/>.
        /// </summary>
        public static decimal? Decimal(Celda celda, out bool valido)
        {
            valido = true;
            if (celda.Numero is decimal numero) return numero;
            if (string.IsNullOrWhiteSpace(celda.Texto)) return null;

            var t = Basura().Replace(celda.Texto, "");
            var punto = t.LastIndexOf('.');
            var coma = t.LastIndexOf(',');
            if (punto >= 0 && coma >= 0)
            {
                // Los dos: el que aparece ÚLTIMO es el decimal ("9.356,80" o "9,356.80").
                t = coma > punto ? t.Replace(".", "").Replace(',', '.') : t.Replace(",", "");
            }
            else if (coma >= 0)
            {
                t = t.Replace(',', '.'); // en Argentina la coma sola es decimal: "9356,8"
            }
            else if (SoloMiles().IsMatch(t))
            {
                t = t.Replace(".", ""); // "1.500" o "1.500.000": puntos de miles
            }

            if (decimal.TryParse(t, NumberStyles.AllowDecimalPoint | NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out var resultado))
            {
                return resultado;
            }
            valido = false;
            return null;
        }

        /// <summary>Sí/No: acepta Si, Sí, S, X, 1, true, verdadero / No, N, 0, false, falso. Vacía = null.</summary>
        public static bool? Booleano(Celda celda, out bool valido)
        {
            valido = true;
            if (celda.EstaVacia) return null;
            switch (TextoClave.Encabezado(celda.Texto))
            {
                case "si" or "s" or "x" or "1" or "true" or "verdadero" or "yes":
                    return true;
                case "no" or "n" or "0" or "false" or "falso":
                    return false;
                default:
                    valido = false;
                    return null;
            }
        }

        /// <summary>Redondeo a 2 decimales "comercial" (0,005 → 0,01), como guarda la base (decimal(x,2)).</summary>
        public static decimal Redondear(decimal valor) => Math.Round(valor, 2, MidpointRounding.AwayFromZero);

        // Todo lo que no es dígito, punto, coma o signo menos: "$", "ARS", espacios, "%".
        [GeneratedRegex(@"[^\d.,\-]")]
        private static partial Regex Basura();

        [GeneratedRegex(@"^-?\d{1,3}(\.\d{3})+$")]
        private static partial Regex SoloMiles();
    }
}
