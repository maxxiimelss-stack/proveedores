using System.Text.RegularExpressions;
using ClosedXML.Excel;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Importacion
{
    /// <summary>
    /// Importación de Productos y Proveedores desde Excel/CSV en DOS PASOS:
    /// 1. Planificar*: lee la planilla y la compara contra la base → un PLAN (qué se crea, qué se actualiza,
    ///    qué se omite y por qué). No modifica nada: es la "vista previa".
    /// 2. Plan.Aplicar: ejecuta ese plan sobre el DbContext. El controller guarda todo en una transacción.
    /// Confirmar vuelve a planificar con el mismo archivo (el servidor no guarda nada entre los dos pasos),
    /// así que lo que se aplica refleja la base EN ESE MOMENTO, aunque alguien haya cambiado algo en el medio.
    /// La lógica no toca HTTP ni la base directamente: por eso se testea con datos armados a mano.
    /// </summary>
    public sealed partial class ExcelImportService
    {
        // Límites de las columnas (mismos que los DTOs de alta).
        private const int NombreMax = 100;
        private const int RazonSocialMax = 150;
        private const int UnidadMax = 30;
        private const decimal CantidadMax = 99_999_999.99m;

        // Encabezados aceptados, YA normalizados (sin tildes, espacios ni símbolos): "Costo ($)" → "costo".
        private static readonly string[] AliasNombreProducto = ["nombre", "producto", "descripcion", "articulo", "item"];
        private static readonly string[] AliasPrecio = ["preciocosto", "costo", "precio", "preciodecosto", "costounitario", "preciounitario"];
        private static readonly string[] AliasProveedor = ["proveedor", "razonsocial"];
        private static readonly string[] AliasStockActual = ["stockactual", "stock"];
        private static readonly string[] AliasStockMinimo = ["stockminimo", "minimo", "stockmin"];
        private static readonly string[] AliasUnidad = ["unidaddefecto", "unidad", "unidaddemedida", "um"];

        private static readonly string[] AliasRazonSocial = ["razonsocial", "proveedor", "nombre"];
        private static readonly string[] AliasTelefono = ["telefono", "tel", "celular", "whatsapp"];
        private static readonly string[] AliasContraBoleta = ["escontraboleta", "contraboleta"];
        private static readonly string[] AliasDescuento = ["descuentohabitual", "descuento"];
        private static readonly string[] AliasSinIva = ["preciossiniva", "siniva"];

        public TablaPlanilla Leer(Stream contenido, string nombreArchivo) => LectorPlanilla.Leer(contenido, nombreArchivo);

        // =====================================================================================
        // PRODUCTOS
        // =====================================================================================

        /// <param name="productos">TODOS los productos, con su Proveedor cargado (Include).</param>
        /// <param name="proveedores">Proveedores ACTIVOS (con los que se puede vincular).</param>
        public PlanImportacionProductos PlanificarProductos(TablaPlanilla tabla, IEnumerable<Producto> productos, IEnumerable<Proveedor> proveedores)
        {
            var encabezados = tabla.Encabezados.Select(TextoClave.Encabezado).ToList();

            var colNombre = Buscar(encabezados, AliasNombreProducto);
            if (colNombre < 0)
            {
                // Planillas como la de materia prima traen la primera columna SIN título: es el nombre.
                colNombre = encabezados.Count > 0 && encabezados[0] == "" ? 0
                    : throw new ImportacionException(
                        $"No encontramos la columna del nombre del producto. Columnas leídas: {Listar(tabla.Encabezados)}.");
            }
            var colPrecio = Buscar(encabezados, AliasPrecio);
            if (colPrecio < 0)
            {
                throw new ImportacionException(
                    $"No encontramos la columna del costo (PrecioCosto, Costo o Precio). Columnas leídas: {Listar(tabla.Encabezados)}.");
            }
            var colProveedor = Buscar(encabezados, AliasProveedor);
            var colStock = Buscar(encabezados, AliasStockActual);
            var colStockMinimo = Buscar(encabezados, AliasStockMinimo);
            var colUnidad = Buscar(encabezados, AliasUnidad);

            var proveedoresPorClave = PorClave(proveedores, p => p.RazonSocial, p => p.Id);
            var productosPorClave = PorClave(productos, p => p.Nombre, p => p.Id);

            var plan = new PlanImportacionProductos(proveedoresPorClave);
            var vistos = new Dictionary<string, int>();

            foreach (var fila in tabla.Filas)
            {
                var nombre = TextoClave.Limpio(fila[colNombre].Texto);
                var celdaPrecio = fila[colPrecio];
                var nombreProveedor = colProveedor >= 0 ? TextoClave.Limpio(fila[colProveedor].Texto) : "";

                // Fila vacía o separadora ("FIAMBRES Y EMBUTIDOS", "Harina sarraceno  kg"): sin precio NI proveedor.
                if (fila.EstaVacia || (celdaPrecio.EstaVacia && nombreProveedor == ""))
                {
                    plan.FilasIgnoradas++;
                    continue;
                }

                void Omitir(string motivo) => plan.Omitidas.Add(new FilaAvisoDTO { Fila = fila.Numero, Nombre = nombre == "" ? null : nombre, Motivo = motivo });

                if (nombre == "") { Omitir("Falta el nombre del producto."); continue; }
                if (nombre.Length > NombreMax) { Omitir($"El nombre tiene más de {NombreMax} caracteres."); continue; }
                if (nombreProveedor.Length > RazonSocialMax) { Omitir($"El proveedor tiene más de {RazonSocialMax} caracteres."); continue; }

                var precio = ValoresPlanilla.Decimal(celdaPrecio, out _);
                if (precio is not > 0)
                {
                    Omitir(celdaPrecio.EstaVacia ? "Falta el costo." : $"El costo \"{celdaPrecio.Texto}\" no es un número mayor a 0.");
                    continue;
                }
                if (precio > 9_999_999_999_999_999.99m) { Omitir("El costo es demasiado grande."); continue; }

                string? unidad = null;
                var traeUnidad = colUnidad >= 0 && !fila[colUnidad].EstaVacia;
                if (traeUnidad)
                {
                    unidad = TextoClave.Limpio(fila[colUnidad].Texto);
                    if (unidad.Length > UnidadMax) { Omitir($"La unidad tiene más de {UnidadMax} caracteres."); continue; }
                }

                if (!LeerCantidad(fila, colStock, "stock", out var stock, out var errorStock)) { Omitir(errorStock!); continue; }
                if (!LeerCantidad(fila, colStockMinimo, "stock mínimo", out var stockMinimo, out var errorMinimo)) { Omitir(errorMinimo!); continue; }

                var clave = TextoClave.Nombre(nombre);
                if (vistos.TryGetValue(clave, out var filaAnterior))
                {
                    Omitir($"Repetido: el mismo producto ya está en la fila {filaAnterior}.");
                    continue;
                }
                vistos[clave] = fila.Numero;

                productosPorClave.TryGetValue(clave, out var existente);
                if (nombreProveedor == "" && existente is null)
                {
                    Omitir("Falta el proveedor (un producto nuevo no se puede crear sin proveedor).");
                    continue;
                }

                string? claveProveedor = null;
                if (nombreProveedor != "")
                {
                    claveProveedor = TextoClave.Nombre(nombreProveedor);
                    if (!proveedoresPorClave.ContainsKey(claveProveedor))
                    {
                        // TryAdd: si el mismo proveedor nuevo aparece en varias filas, se crea UNA vez (con la primera escritura).
                        plan.ProveedoresNuevos.TryAdd(claveProveedor, nombreProveedor);
                    }
                }

                var accion = new AccionProducto(fila.Numero, existente, nombre, claveProveedor, ValoresPlanilla.Redondear(precio.Value),
                    traeUnidad, unidad, stock, stockMinimo);

                if (existente is null)
                {
                    plan.Acciones.Add(accion);
                    continue;
                }

                // Qué cambia respecto de lo que hay en la base.
                if (existente.PrecioCosto != accion.PrecioCosto) accion.Cambios.Add("Costo");
                if (claveProveedor is not null
                    && (!proveedoresPorClave.TryGetValue(claveProveedor, out var destino) || destino.Id != existente.ProveedorId))
                {
                    accion.Cambios.Add("Proveedor");
                }
                if (traeUnidad && existente.UnidadDefecto != unidad) accion.Cambios.Add("Unidad");
                if (stock.HasValue && existente.StockActual != stock) accion.Cambios.Add("Stock");
                if (stockMinimo.HasValue && existente.StockMinimo != stockMinimo) accion.Cambios.Add("Stock mínimo");

                if (accion.Cambios.Count == 0) plan.SinCambios++;
                else plan.Acciones.Add(accion);
            }

            return plan;
        }

        /// <summary>Lee una cantidad opcional (stock). Vacía = null (no se toca). Devuelve false con el motivo si es inválida.</summary>
        private static bool LeerCantidad(FilaPlanilla fila, int columna, string etiqueta, out decimal? valor, out string? error)
        {
            valor = null;
            error = null;
            if (columna < 0 || fila[columna].EstaVacia) return true;

            var leido = ValoresPlanilla.Decimal(fila[columna], out var valido);
            if (!valido || leido is null || leido < 0 || leido > CantidadMax)
            {
                error = $"El {etiqueta} \"{fila[columna].Texto}\" no es un número válido (0 o más).";
                return false;
            }
            valor = ValoresPlanilla.Redondear(leido.Value);
            return true;
        }

        // =====================================================================================
        // PROVEEDORES
        // =====================================================================================

        /// <param name="proveedores">Proveedores ACTIVOS.</param>
        public PlanImportacionProveedores PlanificarProveedores(TablaPlanilla tabla, IEnumerable<Proveedor> proveedores)
        {
            var encabezados = tabla.Encabezados.Select(TextoClave.Encabezado).ToList();

            var colRazon = Buscar(encabezados, AliasRazonSocial);
            if (colRazon < 0)
            {
                colRazon = encabezados.Count > 0 && encabezados[0] == "" ? 0
                    : throw new ImportacionException(
                        $"No encontramos la columna de la razón social (RazonSocial, Proveedor o Nombre). Columnas leídas: {Listar(tabla.Encabezados)}.");
            }
            var colTelefono = Buscar(encabezados, AliasTelefono);
            var colContraBoleta = Buscar(encabezados, AliasContraBoleta);
            var colDescuento = Buscar(encabezados, AliasDescuento);
            var colSinIva = Buscar(encabezados, AliasSinIva);

            var proveedoresPorClave = PorClave(proveedores, p => p.RazonSocial, p => p.Id);
            var plan = new PlanImportacionProveedores();
            var vistos = new Dictionary<string, int>();

            foreach (var fila in tabla.Filas)
            {
                var razon = TextoClave.Limpio(fila[colRazon].Texto);
                if (fila.EstaVacia || razon == "")
                {
                    plan.FilasIgnoradas++;
                    continue;
                }

                void Omitir(string motivo) => plan.Omitidas.Add(new FilaAvisoDTO { Fila = fila.Numero, Nombre = razon, Motivo = motivo });

                if (razon.Length > RazonSocialMax) { Omitir($"La razón social tiene más de {RazonSocialMax} caracteres."); continue; }

                bool? contraBoleta = null, sinIva = null;
                if (colContraBoleta >= 0)
                {
                    contraBoleta = ValoresPlanilla.Booleano(fila[colContraBoleta], out var ok);
                    if (!ok) { Omitir($"\"Contra boleta\" debe ser Sí o No (se leyó \"{fila[colContraBoleta].Texto}\")."); continue; }
                }
                if (colSinIva >= 0)
                {
                    sinIva = ValoresPlanilla.Booleano(fila[colSinIva], out var ok);
                    if (!ok) { Omitir($"\"Precios sin IVA\" debe ser Sí o No (se leyó \"{fila[colSinIva].Texto}\")."); continue; }
                }

                decimal? descuento = null;
                if (colDescuento >= 0 && !fila[colDescuento].EstaVacia)
                {
                    descuento = ValoresPlanilla.Decimal(fila[colDescuento], out var ok);
                    if (!ok || descuento is null or < 0 or > 100)
                    {
                        Omitir($"El descuento \"{fila[colDescuento].Texto}\" debe ser un porcentaje de 0 a 100.");
                        continue;
                    }
                    descuento = ValoresPlanilla.Redondear(descuento.Value);
                }

                // Teléfono opcional. Si viene pero no es válido, el proveedor igual se importa (sin ese dato) y se avisa.
                string? telefono = null;
                if (colTelefono >= 0 && !fila[colTelefono].EstaVacia)
                {
                    var digitos = SoloDigitos().Replace(fila[colTelefono].Texto ?? "", "");
                    if (TelefonoValido().IsMatch(digitos)) telefono = digitos;
                    else plan.Avisos.Add(new FilaAvisoDTO
                    {
                        Fila = fila.Numero,
                        Nombre = razon,
                        Motivo = $"Teléfono \"{fila[colTelefono].Texto}\" inválido (con código de país, ej: 5491112345678): se deja sin cambiar.",
                    });
                }

                var clave = TextoClave.Nombre(razon);
                if (vistos.TryGetValue(clave, out var filaAnterior))
                {
                    Omitir($"Repetido: el mismo proveedor ya está en la fila {filaAnterior}.");
                    continue;
                }
                vistos[clave] = fila.Numero;

                proveedoresPorClave.TryGetValue(clave, out var existente);
                var accion = new AccionProveedor(fila.Numero, existente, razon, telefono, contraBoleta, descuento, sinIva);

                if (existente is null)
                {
                    plan.Acciones.Add(accion);
                    continue;
                }

                if (telefono is not null && existente.Telefono != telefono) accion.Cambios.Add("Teléfono");
                if (contraBoleta.HasValue && existente.EsContraBoleta != contraBoleta) accion.Cambios.Add("Contra boleta");
                if (descuento.HasValue && existente.DescuentoHabitual != descuento) accion.Cambios.Add("Descuento");
                if (sinIva.HasValue && existente.PreciosSinIva != sinIva) accion.Cambios.Add("Precios sin IVA");

                if (accion.Cambios.Count == 0) plan.SinCambios++;
                else plan.Acciones.Add(accion);
            }

            return plan;
        }

        // =====================================================================================
        // PLANTILLAS
        // =====================================================================================

        public byte[] PlantillaProductos() => CrearPlantilla("Productos",
            ["Nombre", "PrecioCosto", "Proveedor", "Unidad", "StockActual", "StockMinimo"],
            [
                ["Harina 0000", 972m, "Distribuidora Avenida", "kg", 10m, 5m],
                ["Leche entera", 1366.30m, "Distribuidora Carlitos SA", "L", null, null],
            ],
            "Obligatorias: Nombre, PrecioCosto (mayor a 0) y Proveedor (para productos nuevos). " +
            "Si el proveedor no existe, se crea solo. Unidad y stocks son opcionales.");

        public byte[] PlantillaProveedores() => CrearPlantilla("Proveedores",
            ["RazonSocial", "Telefono", "EsContraBoleta", "DescuentoHabitual", "PreciosSinIva"],
            [
                ["Distribuidora Avenida", "5491112345678", "No", 10m, "Sí"],
                ["Frutería Tiziana", null, "Sí", null, "No"],
            ],
            "Obligatoria: RazonSocial. Teléfono con código de país, sin espacios. Contra boleta y Precios sin IVA: Sí / No. " +
            "Descuento: porcentaje de 0 a 100.");

        private static byte[] CrearPlantilla(string nombreHoja, string[] encabezados, object?[][] ejemplos, string ayuda)
        {
            using var libro = new XLWorkbook();
            var hoja = libro.Worksheets.Add(nombreHoja);

            for (var c = 0; c < encabezados.Length; c++)
            {
                var celda = hoja.Cell(1, c + 1);
                celda.Value = encabezados[c];
                celda.Style.Font.Bold = true;
                celda.Style.Fill.BackgroundColor = XLColor.FromHtml("#F3F4F6");
            }
            for (var f = 0; f < ejemplos.Length; f++)
            {
                for (var c = 0; c < ejemplos[f].Length; c++)
                {
                    hoja.Cell(f + 2, c + 1).Value = ejemplos[f][c] switch
                    {
                        decimal d => d,
                        string s => s,
                        _ => Blank.Value,
                    };
                }
            }

            // La ayuda va en una segunda hoja: así la primera queda solo con datos (es la que se importa).
            var hojaAyuda = libro.Worksheets.Add("Ayuda");
            hojaAyuda.Cell(1, 1).Value = ayuda;
            hojaAyuda.Cell(2, 1).Value = "Borrá las filas de ejemplo antes de importar. Mayúsculas, tildes y espacios no importan.";

            hoja.Columns().AdjustToContents();
            hoja.SheetView.FreezeRows(1);

            using var salida = new MemoryStream();
            libro.SaveAs(salida);
            return salida.ToArray();
        }

        // =====================================================================================
        // Helpers
        // =====================================================================================

        private static int Buscar(List<string> encabezados, string[] alias)
        {
            // Respeta el orden de los alias: "preciocosto" gana sobre "precio" si están las dos columnas.
            foreach (var a in alias)
            {
                var i = encabezados.IndexOf(a);
                if (i >= 0) return i;
            }
            return -1;
        }

        /// <summary>Diccionario por clave normalizada. Si en la base hay dos con la misma clave, gana el más antiguo (menor Id).</summary>
        private static Dictionary<string, T> PorClave<T>(IEnumerable<T> items, Func<T, string> texto, Func<T, int> id) =>
            items
                .OrderBy(id)
                .GroupBy(i => TextoClave.Nombre(texto(i)))
                .ToDictionary(g => g.Key, g => g.First());

        private static string Listar(IEnumerable<string> encabezados)
        {
            var visibles = encabezados.Select(e => e.Trim()).Where(e => e != "").Select(e => $"\"{e}\"").ToList();
            return visibles.Count == 0 ? "ninguna con título" : string.Join(", ", visibles);
        }

        [GeneratedRegex(@"\D")]
        private static partial Regex SoloDigitos();

        [GeneratedRegex(@"^[1-9]\d{9,14}$")]
        private static partial Regex TelefonoValido();
    }

    // =========================================================================================
    // PLANES: lo que se va a hacer. Preview → DTO; Aplicar → cambios en el DbContext (sin guardar).
    // =========================================================================================

    public sealed class AccionProducto(int fila, Producto? existente, string nombre, string? claveProveedor, decimal precioCosto,
        bool traeUnidad, string? unidad, decimal? stockActual, decimal? stockMinimo)
    {
        public int Fila { get; } = fila;
        public Producto? Existente { get; } = existente;
        public string Nombre { get; } = nombre;
        /// <summary>Null = la fila no trae proveedor: se mantiene el actual.</summary>
        public string? ClaveProveedor { get; } = claveProveedor;
        public decimal PrecioCosto { get; } = precioCosto;
        public bool TraeUnidad { get; } = traeUnidad;
        public string? Unidad { get; } = unidad;
        public decimal? StockActual { get; } = stockActual;
        public decimal? StockMinimo { get; } = stockMinimo;
        public List<string> Cambios { get; } = [];
    }

    public sealed class PlanImportacionProductos(Dictionary<string, Proveedor> proveedoresExistentes)
    {
        /// <summary>Clave normalizada → nombre tal como se escribió la primera vez.</summary>
        public Dictionary<string, string> ProveedoresNuevos { get; } = [];
        /// <summary>Altas y modificaciones (las filas "sin cambios" no generan acción).</summary>
        public List<AccionProducto> Acciones { get; } = [];
        public List<FilaAvisoDTO> Omitidas { get; } = [];
        public int SinCambios { get; set; }
        public int FilasIgnoradas { get; set; }

        private string? NombreProveedor(string? clave) =>
            clave is null ? null
            : proveedoresExistentes.TryGetValue(clave, out var p) ? p.RazonSocial
            : ProveedoresNuevos[clave];

        public ImportacionProductosPreviewDTO APreview()
        {
            ProductoImportadoDTO Dto(AccionProducto a) => new()
            {
                Fila = a.Fila,
                Nombre = a.Existente?.Nombre ?? a.Nombre,
                Proveedor = NombreProveedor(a.ClaveProveedor) ?? a.Existente?.Proveedor?.RazonSocial,
                PrecioCosto = a.PrecioCosto,
                Unidad = a.TraeUnidad ? a.Unidad : a.Existente?.UnidadDefecto,
                StockActual = a.StockActual,
                StockMinimo = a.StockMinimo,
                PrecioAnterior = a.Existente?.PrecioCosto,
                ProveedorAnterior = a.Existente?.Proveedor?.RazonSocial,
                Cambios = a.Cambios,
            };

            return new ImportacionProductosPreviewDTO
            {
                Nuevos = Acciones.Where(a => a.Existente is null).Select(Dto).ToList(),
                Actualizados = Acciones.Where(a => a.Existente is not null).Select(Dto).ToList(),
                SinCambios = SinCambios,
                ProveedoresNuevos = ProveedoresNuevos.Values.OrderBy(n => n).ToList(),
                Omitidas = Omitidas,
                FilasIgnoradas = FilasIgnoradas,
            };
        }

        /// <summary>
        /// Aplica el plan sobre el DbContext SIN guardar. Las entidades existentes tienen que estar TRACKEADAS
        /// (cargadas sin AsNoTracking) para que EF detecte los cambios. Los productos nuevos se vinculan a su
        /// proveedor por la propiedad de navegación: EF inserta primero el proveedor y después usa su Id.
        /// </summary>
        public ResultadoImportacionDTO Aplicar(ApplicationDbContext context)
        {
            var proveedores = new Dictionary<string, Proveedor>(proveedoresExistentes);
            foreach (var (clave, nombre) in ProveedoresNuevos)
            {
                var proveedor = new Proveedor { RazonSocial = nombre, Telefono = "", Activo = true };
                context.Add(proveedor);
                proveedores[clave] = proveedor;
            }

            foreach (var a in Acciones)
            {
                if (a.Existente is null)
                {
                    context.Add(new Producto
                    {
                        Nombre = a.Nombre,
                        PrecioCosto = a.PrecioCosto,
                        Proveedor = proveedores[a.ClaveProveedor!],
                        UnidadDefecto = a.Unidad,
                        StockActual = a.StockActual ?? 0,
                        StockMinimo = a.StockMinimo ?? 0,
                    });
                    continue;
                }

                var p = a.Existente;
                p.PrecioCosto = a.PrecioCosto;
                if (a.ClaveProveedor is not null) p.Proveedor = proveedores[a.ClaveProveedor];
                if (a.TraeUnidad) p.UnidadDefecto = a.Unidad;
                if (a.StockActual.HasValue) p.StockActual = a.StockActual.Value;
                if (a.StockMinimo.HasValue) p.StockMinimo = a.StockMinimo.Value;
            }

            return new ResultadoImportacionDTO
            {
                Creados = Acciones.Count(a => a.Existente is null),
                Actualizados = Acciones.Count(a => a.Existente is not null),
                SinCambios = SinCambios,
                ProveedoresCreados = ProveedoresNuevos.Count,
                Omitidas = Omitidas.Count,
            };
        }
    }

    public sealed class AccionProveedor(int fila, Proveedor? existente, string razonSocial, string? telefono,
        bool? esContraBoleta, decimal? descuentoHabitual, bool? preciosSinIva)
    {
        public int Fila { get; } = fila;
        public Proveedor? Existente { get; } = existente;
        public string RazonSocial { get; } = razonSocial;
        public string? Telefono { get; } = telefono;
        public bool? EsContraBoleta { get; } = esContraBoleta;
        public decimal? DescuentoHabitual { get; } = descuentoHabitual;
        public bool? PreciosSinIva { get; } = preciosSinIva;
        public List<string> Cambios { get; } = [];
    }

    public sealed class PlanImportacionProveedores
    {
        public List<AccionProveedor> Acciones { get; } = [];
        public List<FilaAvisoDTO> Omitidas { get; } = [];
        public List<FilaAvisoDTO> Avisos { get; } = [];
        public int SinCambios { get; set; }
        public int FilasIgnoradas { get; set; }

        public ImportacionProveedoresPreviewDTO APreview()
        {
            static ProveedorImportadoDTO Dto(AccionProveedor a) => new()
            {
                Fila = a.Fila,
                RazonSocial = a.Existente?.RazonSocial ?? a.RazonSocial,
                Telefono = a.Telefono,
                EsContraBoleta = a.EsContraBoleta,
                DescuentoHabitual = a.DescuentoHabitual,
                PreciosSinIva = a.PreciosSinIva,
                Cambios = a.Cambios,
            };

            return new ImportacionProveedoresPreviewDTO
            {
                Nuevos = Acciones.Where(a => a.Existente is null).Select(Dto).ToList(),
                Actualizados = Acciones.Where(a => a.Existente is not null).Select(Dto).ToList(),
                SinCambios = SinCambios,
                Omitidas = Omitidas,
                Avisos = Avisos,
                FilasIgnoradas = FilasIgnoradas,
            };
        }

        /// <summary>Aplica el plan sin guardar. Solo pisa los datos que vienen en el Excel.</summary>
        public ResultadoImportacionDTO Aplicar(ApplicationDbContext context)
        {
            foreach (var a in Acciones)
            {
                if (a.Existente is null)
                {
                    context.Add(new Proveedor
                    {
                        RazonSocial = a.RazonSocial,
                        Telefono = a.Telefono ?? "",
                        EsContraBoleta = a.EsContraBoleta ?? false,
                        DescuentoHabitual = a.DescuentoHabitual ?? 0,
                        PreciosSinIva = a.PreciosSinIva ?? false,
                        Activo = true,
                    });
                    continue;
                }

                var p = a.Existente;
                if (a.Telefono is not null) p.Telefono = a.Telefono;
                if (a.EsContraBoleta.HasValue) p.EsContraBoleta = a.EsContraBoleta.Value;
                if (a.DescuentoHabitual.HasValue) p.DescuentoHabitual = a.DescuentoHabitual.Value;
                if (a.PreciosSinIva.HasValue) p.PreciosSinIva = a.PreciosSinIva.Value;
            }

            return new ResultadoImportacionDTO
            {
                Creados = Acciones.Count(a => a.Existente is null),
                Actualizados = Acciones.Count(a => a.Existente is not null),
                SinCambios = SinCambios,
                Omitidas = Omitidas.Count,
            };
        }
    }
}
