using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Importacion;

namespace StockControl.API.Controllers
{
    /// <summary>
    /// Importación desde Excel (.xlsx) o CSV, en dos pasos:
    /// 1. POST .../importar/preview   → lee el archivo y devuelve qué pasaría. NO guarda nada.
    /// 2. POST .../importar/confirmar → recibe EL MISMO archivo, vuelve a planificar y aplica en una transacción.
    /// Las rutas cuelgan de /api/productos y /api/proveedores (son acciones sobre esos recursos), pero viven en
    /// este controller aparte para no mezclar la lógica de archivos con el ABM.
    /// </summary>
    [ApiController]
    [Authorize]
    [Route("api")]
    public class ImportacionController : ControllerBase
    {
        private const string TipoXlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

        private readonly ApplicationDbContext context;
        private readonly ExcelImportService importador;

        public ImportacionController(ApplicationDbContext context, ExcelImportService importador)
        {
            this.context = context;
            this.importador = importador;
        }

        // ---------- Productos ----------

        [HttpPost("productos/importar/preview")]
        [RequestSizeLimit(LectorPlanilla.TamanioMaximoBytes + 64 * 1024)]
        public async Task<ActionResult<ImportacionProductosPreviewDTO>> PreviewProductos(IFormFile? archivo)
        {
            try
            {
                var tabla = await LeerArchivo(archivo);
                var plan = await PlanificarProductos(tabla, tracking: false);
                return plan.APreview();
            }
            catch (ImportacionException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("productos/importar/confirmar")]
        [RequestSizeLimit(LectorPlanilla.TamanioMaximoBytes + 64 * 1024)]
        public async Task<ActionResult<ResultadoImportacionDTO>> ConfirmarProductos(IFormFile? archivo)
        {
            try
            {
                var tabla = await LeerArchivo(archivo);

                // Todo o nada: si falla un solo INSERT/UPDATE, no queda nada a medias (ni proveedores sueltos).
                await using var transaccion = await context.Database.BeginTransactionAsync();
                var plan = await PlanificarProductos(tabla, tracking: true);
                var resultado = plan.Aplicar(context);
                await context.SaveChangesAsync();
                await transaccion.CommitAsync();

                return resultado;
            }
            catch (ImportacionException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("productos/importar/plantilla")]
        public FileContentResult PlantillaProductos() =>
            File(importador.PlantillaProductos(), TipoXlsx, "plantilla-productos.xlsx");

        // ---------- Proveedores ----------

        [HttpPost("proveedores/importar/preview")]
        [RequestSizeLimit(LectorPlanilla.TamanioMaximoBytes + 64 * 1024)]
        public async Task<ActionResult<ImportacionProveedoresPreviewDTO>> PreviewProveedores(IFormFile? archivo)
        {
            try
            {
                var tabla = await LeerArchivo(archivo);
                var proveedores = await context.Proveedores.AsNoTracking().Where(p => p.Activo).ToListAsync();
                return importador.PlanificarProveedores(tabla, proveedores).APreview();
            }
            catch (ImportacionException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("proveedores/importar/confirmar")]
        [RequestSizeLimit(LectorPlanilla.TamanioMaximoBytes + 64 * 1024)]
        public async Task<ActionResult<ResultadoImportacionDTO>> ConfirmarProveedores(IFormFile? archivo)
        {
            try
            {
                var tabla = await LeerArchivo(archivo);

                await using var transaccion = await context.Database.BeginTransactionAsync();
                // Trackeados (sin AsNoTracking): EF detecta los cambios que hace Aplicar.
                var proveedores = await context.Proveedores.Where(p => p.Activo).ToListAsync();
                var resultado = importador.PlanificarProveedores(tabla, proveedores).Aplicar(context);
                await context.SaveChangesAsync();
                await transaccion.CommitAsync();

                return resultado;
            }
            catch (ImportacionException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("proveedores/importar/plantilla")]
        public FileContentResult PlantillaProveedores() =>
            File(importador.PlantillaProveedores(), TipoXlsx, "plantilla-proveedores.xlsx");

        // ---------- Helpers ----------

        private async Task<TablaPlanilla> LeerArchivo(IFormFile? archivo)
        {
            if (archivo is null || archivo.Length == 0)
            {
                throw new ImportacionException("Elegí un archivo .xlsx o .csv.");
            }
            if (archivo.Length > LectorPlanilla.TamanioMaximoBytes)
            {
                throw new ImportacionException("El archivo pesa más de 5 MB.");
            }

            // ClosedXML necesita poder moverse por el archivo (Seek): el stream del request no lo permite.
            using var memoria = new MemoryStream();
            await archivo.CopyToAsync(memoria);
            memoria.Position = 0;
            return importador.Leer(memoria, archivo.FileName);
        }

        private async Task<PlanImportacionProductos> PlanificarProductos(TablaPlanilla tabla, bool tracking)
        {
            IQueryable<Entidades.Producto> productos = context.Productos.Include(p => p.Proveedor);
            IQueryable<Entidades.Proveedor> proveedores = context.Proveedores.Where(p => p.Activo);
            if (!tracking)
            {
                productos = productos.AsNoTracking();
                proveedores = proveedores.AsNoTracking();
            }

            // Proveedores primero: con tracking, los Proveedor que trae el Include de productos son LAS MISMAS
            // instancias (identity map de EF), así vincular por navegación no duplica nada.
            var listaProveedores = await proveedores.ToListAsync();
            var listaProductos = await productos.ToListAsync();
            return importador.PlanificarProductos(tabla, listaProductos, listaProveedores);
        }
    }
}
