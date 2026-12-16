using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Entidades;
using StockControl.API.Utilidades;

namespace StockControl.API.Controllers
{
    /// <summary>
    /// Cuenta corriente de un proveedor: facturas (deuda), pagos y notas de crédito / ajustes.
    /// Ruta anidada bajo el proveedor porque una factura o un pago no existen sin él:
    /// /api/proveedores/5/cuenta-corriente/facturas se lee como "las facturas del proveedor 5".
    /// Los proveedores dados de baja (Activo = false) responden 404, igual que en ProveedoresController.
    /// </summary>
    [ApiController]
    [Authorize]
    [Route("api/proveedores/{proveedorId:int}/cuenta-corriente")]
    public class CuentaCorrienteController : ControllerBase
    {
        private readonly ApplicationDbContext context;
        private readonly IMapper mapper;

        public CuentaCorrienteController(ApplicationDbContext context, IMapper mapper)
        {
            this.context = context;
            this.mapper = mapper;
        }

        /// <summary>Resumen (totales y saldo) + historial cronológico con saldo acumulado.</summary>
        [HttpGet]
        public async Task<ActionResult<CuentaCorrienteDTO>> Get(int proveedorId)
        {
            var proveedor = await context.Proveedores
                .AsNoTracking()
                .Include(p => p.Facturas)
                .Include(p => p.Pagos)
                .Include(p => p.NotasCredito)
                // Varias colecciones en un mismo Include generan un JOIN "cartesiano" (facturas × pagos × notas filas).
                // AsSplitQuery hace una consulta chica por colección en lugar de una gigante.
                .AsSplitQuery()
                .FirstOrDefaultAsync(p => p.Id == proveedorId && p.Activo);

            if (proveedor is null)
            {
                return NotFound();
            }

            return CalculadoraCuentaCorriente.Calcular(proveedor);
        }

        // ---------- Facturas ----------

        [HttpGet("facturas/{facturaId:int}", Name = "ObtenerFactura")]
        public async Task<ActionResult<FacturaDTO>> GetFactura(int proveedorId, int facturaId)
        {
            var factura = await context.Facturas
                .AsNoTracking()
                .FirstOrDefaultAsync(f => f.Id == facturaId && f.ProveedorId == proveedorId && f.Proveedor.Activo);

            if (factura is null)
            {
                return NotFound();
            }

            return mapper.Map<FacturaDTO>(factura);
        }

        [HttpPost("facturas")]
        public async Task<ActionResult<FacturaDTO>> PostFactura(int proveedorId, FacturaCreacionDTO facturaCreacionDTO)
        {
            if (!await ExisteProveedorActivo(proveedorId))
            {
                return NotFound("El proveedor especificado no existe.");
            }

            var factura = mapper.Map<Factura>(facturaCreacionDTO);
            // El proveedor sale SIEMPRE de la URL, nunca del body: así no se puede cargar en la cuenta de otro.
            factura.ProveedorId = proveedorId;
            factura.Fecha = facturaCreacionDTO.Fecha ?? DateTime.UtcNow;

            context.Add(factura);
            await context.SaveChangesAsync();

            var facturaDTO = mapper.Map<FacturaDTO>(factura);
            return CreatedAtRoute("ObtenerFactura", new { proveedorId, facturaId = factura.Id }, facturaDTO);
        }

        /// <summary>
        /// Anula la factura (baja LÓGICA): sigue en el historial tachada, pero deja de sumar al saldo.
        /// Una factura ya anulada responde 404, igual que dar de baja dos veces a un proveedor.
        /// </summary>
        [HttpDelete("facturas/{facturaId:int}")]
        public async Task<ActionResult> AnularFactura(int proveedorId, int facturaId)
        {
            var registrosActualizados = await context.Facturas
                .Where(f => f.Id == facturaId && f.ProveedorId == proveedorId && !f.Anulada && f.Proveedor.Activo)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(f => f.Anulada, true)
                    .SetProperty(f => f.FechaAnulacion, DateTime.UtcNow));

            if (registrosActualizados == 0)
            {
                return NotFound();
            }

            return NoContent();
        }

        // ---------- Pagos ----------

        [HttpGet("pagos/{pagoId:int}", Name = "ObtenerPago")]
        public async Task<ActionResult<PagoDTO>> GetPago(int proveedorId, int pagoId)
        {
            var pago = await context.Pagos
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == pagoId && p.ProveedorId == proveedorId && p.Proveedor.Activo);

            if (pago is null)
            {
                return NotFound();
            }

            return mapper.Map<PagoDTO>(pago);
        }

        [HttpPost("pagos")]
        public async Task<ActionResult<PagoDTO>> PostPago(int proveedorId, PagoCreacionDTO pagoCreacionDTO)
        {
            if (!await ExisteProveedorActivo(proveedorId))
            {
                return NotFound("El proveedor especificado no existe.");
            }

            // Se permite pagar más de lo que se debe (queda saldo a favor), por eso no se valida contra el saldo.
            var pago = mapper.Map<Pago>(pagoCreacionDTO);
            pago.ProveedorId = proveedorId;
            pago.Fecha = pagoCreacionDTO.Fecha ?? DateTime.UtcNow;

            context.Add(pago);
            await context.SaveChangesAsync();

            var pagoDTO = mapper.Map<PagoDTO>(pago);
            return CreatedAtRoute("ObtenerPago", new { proveedorId, pagoId = pago.Id }, pagoDTO);
        }

        /// <summary>Anula el pago (baja LÓGICA): queda en el historial pero deja de restar del saldo.</summary>
        [HttpDelete("pagos/{pagoId:int}")]
        public async Task<ActionResult> AnularPago(int proveedorId, int pagoId)
        {
            var registrosActualizados = await context.Pagos
                .Where(p => p.Id == pagoId && p.ProveedorId == proveedorId && !p.Anulado && p.Proveedor.Activo)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(p => p.Anulado, true)
                    .SetProperty(p => p.FechaAnulacion, DateTime.UtcNow));

            if (registrosActualizados == 0)
            {
                return NotFound();
            }

            return NoContent();
        }

        // ---------- Notas de crédito / ajustes ----------
        // Restan del saldo como un pago, pero se registran aparte para no mezclarlas con salidas de plata reales.

        [HttpGet("notas-credito/{notaCreditoId:int}", Name = "ObtenerNotaCredito")]
        public async Task<ActionResult<NotaCreditoDTO>> GetNotaCredito(int proveedorId, int notaCreditoId)
        {
            var nota = await context.NotasCredito
                .AsNoTracking()
                .FirstOrDefaultAsync(n => n.Id == notaCreditoId && n.ProveedorId == proveedorId && n.Proveedor.Activo);

            if (nota is null)
            {
                return NotFound();
            }

            return mapper.Map<NotaCreditoDTO>(nota);
        }

        [HttpPost("notas-credito")]
        public async Task<ActionResult<NotaCreditoDTO>> PostNotaCredito(int proveedorId, NotaCreditoCreacionDTO notaCreditoCreacionDTO)
        {
            if (!await ExisteProveedorActivo(proveedorId))
            {
                return NotFound("El proveedor especificado no existe.");
            }

            var nota = mapper.Map<NotaCredito>(notaCreditoCreacionDTO);
            nota.ProveedorId = proveedorId;
            nota.Fecha = notaCreditoCreacionDTO.Fecha ?? DateTime.UtcNow;

            context.Add(nota);
            await context.SaveChangesAsync();

            var notaDTO = mapper.Map<NotaCreditoDTO>(nota);
            return CreatedAtRoute("ObtenerNotaCredito", new { proveedorId, notaCreditoId = nota.Id }, notaDTO);
        }

        /// <summary>Anula la nota de crédito (baja LÓGICA): queda en el historial pero deja de restar del saldo.</summary>
        [HttpDelete("notas-credito/{notaCreditoId:int}")]
        public async Task<ActionResult> AnularNotaCredito(int proveedorId, int notaCreditoId)
        {
            var registrosActualizados = await context.NotasCredito
                .Where(n => n.Id == notaCreditoId && n.ProveedorId == proveedorId && !n.Anulada && n.Proveedor.Activo)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(n => n.Anulada, true)
                    .SetProperty(n => n.FechaAnulacion, DateTime.UtcNow));

            if (registrosActualizados == 0)
            {
                return NotFound();
            }

            return NoContent();
        }

        private Task<bool> ExisteProveedorActivo(int proveedorId) =>
            context.Proveedores.AnyAsync(p => p.Id == proveedorId && p.Activo);
    }
}
