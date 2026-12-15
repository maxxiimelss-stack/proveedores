using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/pedidos")]
    public class PedidosController : ControllerBase
    {
        private readonly ApplicationDbContext context;
        private readonly IMapper mapper;

        public PedidosController(ApplicationDbContext context, IMapper mapper)
        {
            this.context = context;
            this.mapper = mapper;
        }

        [HttpGet]
        public async Task<IEnumerable<PedidoDTO>> Get()
        {
            var pedidos = await context.Pedidos
                .Include(p => p.Proveedor)
                .Where(p => p.Proveedor.Activo)
                .OrderByDescending(p => p.Fecha)
                .ToListAsync();

            return mapper.Map<IEnumerable<PedidoDTO>>(pedidos);
        }

        [HttpGet("{id:int}", Name = "ObtenerPedido")]
        public async Task<ActionResult<PedidoDTO>> Get(int id)
        {
            var pedido = await context.Pedidos
                .Include(p => p.Proveedor)
                .FirstOrDefaultAsync(p => p.Id == id && p.Proveedor.Activo);

            if (pedido is null)
            {
                return NotFound();
            }

            return mapper.Map<PedidoDTO>(pedido);
        }

        [HttpPost]
        public async Task<ActionResult<PedidoDTO>> Post(PedidoCreacionDTO pedidoCreacionDTO)
        {
            var existeProveedor = await context.Proveedores
                .AnyAsync(p => p.Id == pedidoCreacionDTO.ProveedorId && p.Activo);

            if (!existeProveedor)
            {
                return BadRequest("El proveedor especificado no existe.");
            }

            var pedido = mapper.Map<Pedido>(pedidoCreacionDTO);
            pedido.Fecha = pedidoCreacionDTO.Fecha ?? DateTime.UtcNow;

            context.Add(pedido);
            await context.SaveChangesAsync();
            await context.Entry(pedido).Reference(p => p.Proveedor).LoadAsync();

            var pedidoDTO = mapper.Map<PedidoDTO>(pedido);
            return CreatedAtRoute("ObtenerPedido", new { id = pedido.Id }, pedidoDTO);
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult> Put(int id, PedidoCreacionDTO pedidoCreacionDTO)
        {
            var pedido = await context.Pedidos
                .FirstOrDefaultAsync(p => p.Id == id && p.Proveedor.Activo);

            if (pedido is null)
            {
                return NotFound();
            }

            var existeProveedor = await context.Proveedores
                .AnyAsync(p => p.Id == pedidoCreacionDTO.ProveedorId && p.Activo);

            if (!existeProveedor)
            {
                return BadRequest("El proveedor especificado no existe.");
            }

            mapper.Map(pedidoCreacionDTO, pedido);
            if (pedidoCreacionDTO.Fecha.HasValue)
            {
                pedido.Fecha = pedidoCreacionDTO.Fecha.Value;
            }

            await context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult> Delete(int id)
        {
            var registrosEliminados = await context.Pedidos
                .Where(p => p.Id == id)
                .ExecuteDeleteAsync();

            if (registrosEliminados == 0)
            {
                return NotFound();
            }

            return NoContent();
        }
    }
}
