using ClosedXML.Excel;
using StockControl.API.Entidades;
using StockControl.API.Importacion;

namespace StockControl.API.Tests
{
    /// <summary>
    /// Tests del importador. Las planillas se arman en memoria con ClosedXML, imitando la forma real de
    /// "MATERIA_PRIMA_GENERAL.xlsx": primera columna sin título, "COSTO ($)", títulos de sección, etc.
    /// </summary>
    public class ExcelImportServiceTests
    {
        private readonly ExcelImportService servicio = new();

        /// <summary>Arma un .xlsx en memoria con estas filas (la primera son los encabezados) y lo lee.</summary>
        private TablaPlanilla Planilla(params object?[][] filas)
        {
            using var libro = new XLWorkbook();
            var hoja = libro.Worksheets.Add("Hoja1");
            for (var f = 0; f < filas.Length; f++)
            {
                for (var c = 0; c < filas[f].Length; c++)
                {
                    hoja.Cell(f + 1, c + 1).Value = filas[f][c] switch
                    {
                        null => Blank.Value,
                        string s => s,
                        double d => d,
                        int i => i,
                        _ => throw new ArgumentException("Tipo no soportado"),
                    };
                }
            }
            var memoria = new MemoryStream();
            libro.SaveAs(memoria);
            memoria.Position = 0;
            return servicio.Leer(memoria, "planilla.xlsx");
        }

        private static Proveedor Proveedor(int id, string razon) => new() { Id = id, RazonSocial = razon, Telefono = "5491112345678" };

        private static Producto Producto(int id, string nombre, decimal costo, Proveedor proveedor) =>
            new() { Id = id, Nombre = nombre, PrecioCosto = costo, ProveedorId = proveedor.Id, Proveedor = proveedor };

        [Fact]
        public void Productos_EncabezadosFlexibles_PrimeraColumnaSinTituloEsElNombre()
        {
            var tabla = Planilla(
                [" ", "COSTO ($)", "UNIDAD", "CATEGORIA", "PROVEEDOR", "STOCK"],
                ["Jamon crudo", 25561.2, "kg", "FIAMBRES", "Distribuidora Carlitos SA", null]);

            var preview = servicio.PlanificarProductos(tabla, [], []).APreview();

            var nuevo = Assert.Single(preview.Nuevos);
            Assert.Equal("Jamon crudo", nuevo.Nombre);
            Assert.Equal(25561.20m, nuevo.PrecioCosto);
            Assert.Equal("kg", nuevo.Unidad);
            Assert.Null(nuevo.StockActual); // columna STOCK vacía = no se informa (default 0 al crear)
            Assert.Equal(["Distribuidora Carlitos SA"], preview.ProveedoresNuevos);
        }

        [Fact]
        public void Productos_IgnoraSeparadores_YOmiteConMotivoLasFilasIncompletas()
        {
            var tabla = Planilla(
                ["Nombre", "Costo", "Proveedor"],
                ["FIAMBRES Y EMBUTIDOS", null, null],   // título de sección → se ignora sin aviso
                [null, null, null],                       // vacía
                ["Fernet", null, "Distribuidora Sur"],    // falta precio → omitida
                ["Pimienta", 25043.8, null],              // nuevo sin proveedor → omitido
                ["Leche", "abc", "Distribuidora Sur"],    // precio inválido → omitida
                [null, 100, "Distribuidora Sur"]);        // falta nombre → omitida

            var preview = servicio.PlanificarProductos(tabla, [], []).APreview();

            Assert.Empty(preview.Nuevos);
            Assert.Equal(4, preview.Omitidas.Count);
            Assert.Contains(preview.Omitidas, o => o.Nombre == "Fernet" && o.Motivo.Contains("costo"));
            Assert.Contains(preview.Omitidas, o => o.Nombre == "Pimienta" && o.Motivo.Contains("proveedor"));
            Assert.True(preview.FilasIgnoradas >= 1);
        }

        [Fact]
        public void Productos_Upsert_MatcheaSinMayusculasTildesNiEspacios()
        {
            var carlitos = Proveedor(1, "Distribuidora Carlitos SA");
            var avenida = Proveedor(2, "Distribuidora Avenida");
            var azucar = Producto(10, "Azúcar  rubia", 3000m, carlitos);
            var harina = Producto(11, "Harina 0000", 972m, avenida);

            var tabla = Planilla(
                ["Nombre", "PrecioCosto", "Proveedor"],
                ["  azucar RUBIA ", 3586.3, "distribuidora avenida "], // cambia costo y proveedor
                ["Harina 0000", 972, "Distribuidora Avenida"],         // idéntico → sin cambios
                ["Pimienta", 25043.8, null]);                           // no existe y no trae proveedor → omitido

            var preview = servicio.PlanificarProductos(tabla, [azucar, harina], [carlitos, avenida]).APreview();

            var cambio = Assert.Single(preview.Actualizados);
            Assert.Equal("Azúcar  rubia", cambio.Nombre);
            Assert.Equal(3000m, cambio.PrecioAnterior);
            Assert.Equal(3586.30m, cambio.PrecioCosto);
            Assert.Equal("Distribuidora Carlitos SA", cambio.ProveedorAnterior);
            Assert.Equal("Distribuidora Avenida", cambio.Proveedor);
            Assert.Equal(["Costo", "Proveedor"], cambio.Cambios);
            Assert.Equal(1, preview.SinCambios);
            Assert.Empty(preview.ProveedoresNuevos); // "distribuidora avenida " ya existe
        }

        [Fact]
        public void Productos_FilaSinProveedor_ActualizaElCostoYConservaElProveedor()
        {
            var carlitos = Proveedor(1, "Distribuidora Carlitos SA");
            var pimienta = Producto(10, "Pimienta", 20000m, carlitos);
            var tabla = Planilla(["Nombre", "Costo", "Proveedor"], ["Pimienta", 25043.8, null]);

            var preview = servicio.PlanificarProductos(tabla, [pimienta], [carlitos]).APreview();

            var cambio = Assert.Single(preview.Actualizados);
            Assert.Equal(["Costo"], cambio.Cambios);
            Assert.Equal("Distribuidora Carlitos SA", cambio.Proveedor);
        }

        [Fact]
        public void Productos_ProveedorNuevoEnVariasFilas_SeCreaUnaSolaVez_YRepetidosSeOmiten()
        {
            var tabla = Planilla(
                ["Nombre", "Costo", "Proveedor"],
                ["Pollo", 3860, "Todo Carnes"],
                ["Pechuga", 6400, "todo carnes"],
                ["pollo", 3900, "Todo Carnes"]);

            var preview = servicio.PlanificarProductos(tabla, [], []).APreview();

            Assert.Equal(2, preview.Nuevos.Count);
            Assert.Equal(["Todo Carnes"], preview.ProveedoresNuevos);
            var repetido = Assert.Single(preview.Omitidas);
            Assert.Contains("fila 2", repetido.Motivo);
        }

        [Fact]
        public void Productos_SinColumnaDeCosto_ErrorClaro()
        {
            var tabla = Planilla(["Nombre", "Proveedor"], ["Pollo", "Todo Carnes"]);

            var error = Assert.Throws<ImportacionException>(() => servicio.PlanificarProductos(tabla, [], []));
            Assert.Contains("costo", error.Message);
        }

        [Fact]
        public void Lector_ArchivoQueNoEsExcel_ErrorClaro()
        {
            var basura = new MemoryStream("esto no es un excel"u8.ToArray());

            var error = Assert.Throws<ImportacionException>(() => servicio.Leer(basura, "roto.xlsx"));
            Assert.Contains("No se pudo leer", error.Message);
        }

        [Fact]
        public void Lector_Csv_ConPuntoYComaYDecimalesConComa()
        {
            var csv = "Nombre;Costo;Proveedor\n\"Harina \"\"000\"\"\";$ 1.338,55;Distribuidora Avenida\n"u8.ToArray();
            var tabla = servicio.Leer(new MemoryStream(csv), "lista.csv");

            var preview = servicio.PlanificarProductos(tabla, [], []).APreview();

            var nuevo = Assert.Single(preview.Nuevos);
            Assert.Equal("Harina \"000\"", nuevo.Nombre);
            Assert.Equal(1338.55m, nuevo.PrecioCosto);
        }

        [Fact]
        public void Proveedores_BooleanosFlexibles_DescuentoYTelefonoInvalidoComoAviso()
        {
            var avenida = Proveedor(2, "Distribuidora Avenida");
            var tabla = Planilla(
                ["Razón Social", "Teléfono", "Contra boleta", "Descuento habitual", "Precios sin IVA"],
                ["distribuidora avenida", null, "Sí", 10, "no"],
                ["Frutería Tiziana", "123", "x", null, null],
                ["Lizman", null, "quizás", null, null]);

            var preview = servicio.PlanificarProveedores(tabla, [avenida]).APreview();

            var actualizado = Assert.Single(preview.Actualizados);
            Assert.Equal(["Contra boleta", "Descuento"], actualizado.Cambios);
            var nuevo = Assert.Single(preview.Nuevos);
            Assert.Equal("Frutería Tiziana", nuevo.RazonSocial);
            Assert.True(nuevo.EsContraBoleta);
            Assert.Null(nuevo.Telefono); // "123" no es válido → aviso, se crea sin teléfono
            Assert.Single(preview.Avisos);
            Assert.Contains(preview.Omitidas, o => o.Nombre == "Lizman");
        }

        [Theory]
        [InlineData("9356,8", "9356.8")]
        [InlineData("$ 9.356,80", "9356.80")]
        [InlineData("9,356.80", "9356.80")]
        [InlineData("1.500", "1500")]
        [InlineData("1500.5", "1500.5")]
        public void Valores_NumerosEscritosComoTexto(string texto, string esperado)
        {
            var valor = ValoresPlanilla.Decimal(new Celda(texto), out var valido);

            Assert.True(valido);
            Assert.Equal(decimal.Parse(esperado, System.Globalization.CultureInfo.InvariantCulture), valor);
        }

        [Fact]
        public void Plantillas_SeLeenConElMismoImportador()
        {
            var tabla = servicio.Leer(new MemoryStream(servicio.PlantillaProductos()), "plantilla.xlsx");
            var preview = servicio.PlanificarProductos(tabla, [], []).APreview();

            Assert.Equal(2, preview.Nuevos.Count);
            Assert.Empty(preview.Omitidas);

            var tablaProv = servicio.Leer(new MemoryStream(servicio.PlantillaProveedores()), "plantilla.xlsx");
            Assert.Equal(2, servicio.PlanificarProveedores(tablaProv, []).APreview().Nuevos.Count);
        }
    }
}
