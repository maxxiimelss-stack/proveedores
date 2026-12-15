using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.Entidades;
using StockControl.API.DTOs;

namespace StockControl.API.Controllers
{

    [ApiController]
    [Authorize]
    [Route("api/proveedores")]
    public class ProveedoresController : ControllerBase
    {
        private readonly ApplicationDbContext context;
        private readonly IMapper mapper;

        public ProveedoresController(ApplicationDbContext context, IMapper mapper)
        {
            this.context = context;
            this.mapper = mapper;
        }

        [HttpGet]
        public async Task<IEnumerable<ProveedorDTO>> Get()
        {
            var proveedores = await context.Proveedores
                .Where(p => p.Activo)
                .ToListAsync();

            var dtos = mapper.Map<List<ProveedorDTO>>(proveedores);
            await CompletarMetricasMes(dtos);
            return dtos;
        }

        [HttpGet("{id:int}", Name = "ObtenerProveedor")]
        public async Task<ActionResult<ProveedorDTO>> Get(int id)
        {
            var proveedor = await context.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.Activo);

            if (proveedor is null)
            {
                return NotFound();
            }

            var dto = mapper.Map<ProveedorDTO>(proveedor);
            await CompletarMetricasMes([dto]);
            return dto;
        }

        [HttpPost]
        public async Task<ActionResult<ProveedorDTO>> Post(ProveedorCreacionDTO proveedorCreacionDTO)
        {
            var proveedor = mapper.Map<Proveedor>(proveedorCreacionDTO);
            context.Add(proveedor);
            await context.SaveChangesAsync();

            var proveedorDTO = mapper.Map<ProveedorDTO>(proveedor);
            return CreatedAtRoute("ObtenerProveedor", new { id = proveedor.Id }, proveedorDTO);
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult> Put(int id, ProveedorCreacionDTO proveedorCreacionDTO)
        {
            var proveedor = await context.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.Activo);

            if (proveedor is null)
            {
                return NotFound();
            }

            // Se mapea sobre la entidad existente: lo que no viene en el DTO (Activo, EsContraBoleta si es null) se conserva.
            mapper.Map(proveedorCreacionDTO, proveedor);
            await context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult> Delete(int id)
        {
            var registrosActualizados = await context.Proveedores
                .Where(p => p.Id == id && p.Activo)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.Activo, false));

            if (registrosActualizados == 0)
            {
                return NotFound();
            }

            return NoContent();
        }

        /// <summary>
        /// Completa PedidosMes y MontoMes con una única consulta agrupada por proveedor del mes corriente (UTC).
        /// </summary>
        private async Task CompletarMetricasMes(IReadOnlyCollection<ProveedorDTO> dtos)
        {
            if (dtos.Count == 0)
            {
                return;
            }

            var ahora = DateTime.UtcNow;
            var inicioMes = new DateTime(ahora.Year, ahora.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            var inicioMesSiguiente = inicioMes.AddMonths(1);
            var ids = dtos.Select(d => d.Id).ToList();

            var metricas = await context.Pedidos
                .Where(p => ids.Contains(p.ProveedorId)
                    && p.Fecha >= inicioMes
                    && p.Fecha < inicioMesSiguiente)
                .GroupBy(p => p.ProveedorId)
                .Select(g => new
                {
                    ProveedorId = g.Key,
                    Cantidad = g.Count(),
                    Monto = g.Sum(p => p.MontoTotal)
                })
                .ToDictionaryAsync(m => m.ProveedorId);

            foreach (var dto in dtos)
            {
                if (metricas.TryGetValue(dto.Id, out var m))
                {
                    dto.PedidosMes = m.Cantidad;
                    dto.MontoMes = m.Monto;
                }
            }
        }
    }
}
