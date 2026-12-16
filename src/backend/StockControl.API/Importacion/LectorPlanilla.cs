using System.Globalization;
using System.Text;
using ClosedXML.Excel;

namespace StockControl.API.Importacion
{
    /// <summary>Una celda leída: el texto tal cual y, si en el Excel era un número, también su valor numérico.</summary>
    public readonly record struct Celda(string? Texto, decimal? Numero = null)
    {
        public bool EstaVacia => string.IsNullOrWhiteSpace(Texto) && Numero is null;
    }

    /// <summary>Una fila de datos. Numero es el número de fila en el Excel (para mostrar "fila 14" en los avisos).</summary>
    public sealed record FilaPlanilla(int Numero, IReadOnlyList<Celda> Celdas)
    {
        public Celda this[int columna] => columna >= 0 && columna < Celdas.Count ? Celdas[columna] : default;
        public bool EstaVacia => Celdas.All(c => c.EstaVacia);
    }

    /// <summary>La planilla ya leída: encabezados (primera fila) + filas de datos.</summary>
    public sealed record TablaPlanilla(IReadOnlyList<string> Encabezados, IReadOnlyList<FilaPlanilla> Filas);

    /// <summary>Error del archivo en sí (formato, vacío, columnas). El mensaje se le muestra tal cual al usuario.</summary>
    public sealed class ImportacionException(string mensaje) : Exception(mensaje);

    /// <summary>
    /// Lee .xlsx (con ClosedXML) o .csv y los lleva a la misma forma (TablaPlanilla), así el resto del
    /// importador no sabe ni le importa de qué formato vino el archivo.
    /// </summary>
    public static class LectorPlanilla
    {
        public const long TamanioMaximoBytes = 5 * 1024 * 1024;
        private const int FilasMaximas = 5000;

        public static TablaPlanilla Leer(Stream contenido, string nombreArchivo)
        {
            var extension = Path.GetExtension(nombreArchivo).ToLowerInvariant();
            return extension switch
            {
                ".xlsx" => LeerExcel(contenido),
                ".csv" => LeerCsv(contenido),
                ".xls" => throw new ImportacionException(
                    "El formato .xls (Excel 97-2003) no está soportado. Abrilo en Excel y usá \"Guardar como\" → Libro de Excel (.xlsx)."),
                _ => throw new ImportacionException("Subí un archivo .xlsx o .csv."),
            };
        }

        private static TablaPlanilla LeerExcel(Stream contenido)
        {
            XLWorkbook libro;
            try
            {
                libro = new XLWorkbook(contenido);
            }
            catch (Exception)
            {
                // ClosedXML tira distintos tipos de excepción según lo que esté roto: para el usuario es lo mismo.
                throw new ImportacionException("No se pudo leer el archivo. Verificá que sea un Excel (.xlsx) válido y que no tenga contraseña.");
            }

            using (libro)
            {
                // La primera hoja que tenga algo escrito (hay libros con una portada vacía adelante).
                var hoja = libro.Worksheets.FirstOrDefault(h => h.RangeUsed() is not null)
                    ?? throw new ImportacionException("El archivo no tiene datos.");

                var rango = hoja.RangeUsed()!;
                var primeraColumna = rango.FirstColumn().ColumnNumber();
                var ultimaColumna = rango.LastColumn().ColumnNumber();
                var filas = rango.RowsUsed().ToList();

                if (filas.Count > FilasMaximas + 1)
                {
                    throw new ImportacionException($"El archivo tiene más de {FilasMaximas} filas. Dividilo en partes más chicas.");
                }

                List<Celda> LeerFila(IXLRangeRow fila) =>
                    Enumerable.Range(primeraColumna, ultimaColumna - primeraColumna + 1)
                        .Select(col => LeerCelda(fila.WorksheetRow().Cell(col)))
                        .ToList();

                var encabezados = LeerFila(filas[0]).Select(c => c.Texto ?? "").ToList();
                var datos = filas.Skip(1)
                    .Select(f => new FilaPlanilla(f.WorksheetRow().RowNumber(), LeerFila(f)))
                    .ToList();

                return new TablaPlanilla(encabezados, datos);
            }
        }

        private static Celda LeerCelda(IXLCell celda)
        {
            // Value trae el valor ya calculado de las fórmulas, no la fórmula en sí.
            var valor = celda.Value;
            if (valor.IsBlank) return default;
            if (valor.IsNumber)
            {
                var numero = valor.GetNumber();
                return new Celda(numero.ToString(CultureInfo.InvariantCulture), (decimal)numero);
            }
            if (valor.IsBoolean) return new Celda(valor.GetBoolean() ? "true" : "false");
            if (valor.IsError) return default;
            return new Celda(valor.ToString(CultureInfo.InvariantCulture));
        }

        private static TablaPlanilla LeerCsv(Stream contenido)
        {
            // UTF-8 por defecto (detecta BOM). Un CSV guardado como "CSV (delimitado por comas)" en Windows
            // puede venir en ANSI y las tildes se verían raras: la vista previa lo deja a la vista antes de confirmar.
            using var lector = new StreamReader(contenido, Encoding.UTF8, detectEncodingFromByteOrderMarks: true);
            var lineas = new List<string>();
            while (lector.ReadLine() is { } linea)
            {
                lineas.Add(linea);
                if (lineas.Count > FilasMaximas + 1)
                {
                    throw new ImportacionException($"El archivo tiene más de {FilasMaximas} filas. Dividilo en partes más chicas.");
                }
            }

            var primera = lineas.FindIndex(l => !string.IsNullOrWhiteSpace(l));
            if (primera < 0) throw new ImportacionException("El archivo no tiene datos.");

            // Excel en español exporta con ";" (la coma es el separador decimal); en inglés con ",".
            var separador = lineas[primera].Count(c => c == ';') >= lineas[primera].Count(c => c == ',') ? ';' : ',';

            var encabezados = DividirCsv(lineas[primera], separador);
            var filas = new List<FilaPlanilla>();
            for (var i = primera + 1; i < lineas.Count; i++)
            {
                var celdas = DividirCsv(lineas[i], separador).Select(t => new Celda(t)).ToList();
                filas.Add(new FilaPlanilla(i + 1, celdas));
            }
            return new TablaPlanilla(encabezados, filas);
        }

        /// <summary>Divide una línea CSV respetando comillas: "Harina ""000""; 1 kg" es un solo campo.</summary>
        private static List<string> DividirCsv(string linea, char separador)
        {
            var campos = new List<string>();
            var actual = new StringBuilder();
            var entreComillas = false;
            for (var i = 0; i < linea.Length; i++)
            {
                var c = linea[i];
                if (c == '"')
                {
                    if (entreComillas && i + 1 < linea.Length && linea[i + 1] == '"')
                    {
                        actual.Append('"');
                        i++;
                    }
                    else
                    {
                        entreComillas = !entreComillas;
                    }
                }
                else if (c == separador && !entreComillas)
                {
                    campos.Add(actual.ToString());
                    actual.Clear();
                }
                else
                {
                    actual.Append(c);
                }
            }
            campos.Add(actual.ToString());
            return campos;
        }
    }
}
