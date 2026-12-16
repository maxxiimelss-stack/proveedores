using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Controllers
{
    /// <summary>
    /// Dos formas de registrar un pedido:
    /// 1. A mano (POST /api/pedidos): solo proveedor + monto. Nace Recibido y no toca el stock.
    /// 2. Armado por ítems (POST /api/pedidos/armar): nace Pendiente; al recibirlo
    ///    (POST /api/pedidos/{id}/recibir) suma el stock y actualiza los costos.
    /// </summary>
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
                .Include(p => p.Items.OrderBy(i => i.Id))
                .Where(p => p.Proveedor.Activo)
                .OrderByDescending(p => p.Fecha)
                .AsSplitQuery()
                .ToListAsync();

            return mapper.Map<IEnumerable<PedidoDTO>>(pedidos);
        }

        [HttpGet("{id:int}", Name = "ObtenerPedido")]
        public async Task<ActionResult<PedidoDTO>> Get(int id)
        {
            var pedido = await context.Pedidos
                .Include(p => p.Proveedor)
                .Include(p => p.Items.OrderBy(i => i.Id))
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

        /// <summary>Crea un pedido Pendiente con sus ítems. El costo estimado sale del PrecioCosto actual de cada producto.</summary>
        [HttpPost("armar")]
        public async Task<ActionResult<PedidoDTO>> Armar(PedidoArmadoCreacionDTO dto)
        {
            var existeProveedor = await context.Proveedores
                .AnyAsync(p => p.Id == dto.ProveedorId && p.Activo);

            if (!existeProveedor)
            {
                return BadRequest("El proveedor especificado no existe.");
            }

            // Si el mismo producto viene dos veces, se suman las cantidades (respetando el orden en que llegaron).
            var cantidades = dto.Items
                .GroupBy(i => i.ProductoId)
                .Select(g => new { ProductoId = g.Key, Cantidad = g.Sum(i => i.Cantidad) })
                .ToList();
            var ids = cantidades.Select(c => c.ProductoId).ToList();

            var productos = await context.Productos
                .Where(p => ids.Contains(p.Id) && p.ProveedorId == dto.ProveedorId)
                .ToDictionaryAsync(p => p.Id);

            if (productos.Count != ids.Count)
            {
                return BadRequest("Hay productos que no existen o no son de este proveedor.");
            }

            var pedido = new Pedido
            {
                ProveedorId = dto.ProveedorId,
                Fecha = DateTime.UtcNow,
                Estado = EstadosPedido.Pendiente,
                Items = cantidades.Select(c => new PedidoItem
                {
                    ProductoId = c.ProductoId,
                    NombreProducto = productos[c.ProductoId].Nombre,
                    CantidadPedida = c.Cantidad,
                    PrecioCostoUnitario = productos[c.ProductoId].PrecioCosto,
                }).ToList(),
            };
            pedido.MontoTotal = pedido.Items.Sum(i => i.CantidadPedida * i.PrecioCostoUnitario);

            context.Add(pedido);
            await context.SaveChangesAsync();
            await context.Entry(pedido).Reference(p => p.Proveedor).LoadAsync();

            return CreatedAtRoute("ObtenerPedido", new { id = pedido.Id }, mapper.Map<PedidoDTO>(pedido));
        }

        /// <summary>
        /// Recepción de mercadería: pasa el pedido a Recibido, suma al stock lo que realmente llegó
        /// y, si algún producto vino con otro costo, actualiza su PrecioCosto.
        /// Todo en UNA transacción: o se aplica completo o no se aplica nada.
        /// </summary>
        [HttpPost("{id:int}/recibir")]
        public async Task<ActionResult> Recibir(int id, RecepcionPedidoDTO dto)
        {
            var pedido = await context.Pedidos
                .Include(p => p.Items)
                .FirstOrDefaultAsync(p => p.Id == id && p.Proveedor.Activo);

            if (pedido is null)
            {
                return NotFound();
            }

            if (pedido.Items.Count == 0)
            {
                return BadRequest("Este pedido se cargó a mano y no tiene productos para recibir.");
            }

            if (pedido.Estado != EstadosPedido.Pendiente)
            {
                return Conflict("Este pedido ya fue recibido.");
            }

            var recepciones = dto.Items
                .GroupBy(r => r.PedidoItemId)
                .ToDictionary(g => g.Key, g => g.Last());

            if (recepciones.Keys.Any(itemId => pedido.Items.All(i => i.Id != itemId)))
            {
                return BadRequest("Hay ítems que no pertenecen a este pedido.");
            }

            var ahora = DateTime.UtcNow;
            await using var transaccion = await context.Database.BeginTransactionAsync();

            // Candado contra la doble recepción (dos clicks, dos celulares): el UPDATE solo afecta la fila
            // si TODAVÍA está Pendiente. Si otro request ya la marcó, actualiza 0 filas y cortamos sin tocar stock.
            var marcados = await context.Pedidos
                .Where(p => p.Id == id && p.Estado == EstadosPedido.Pendiente)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(p => p.Estado, EstadosPedido.Recibido)
                    .SetProperty(p => p.FechaRecepcion, ahora));

            if (marcados == 0)
            {
                return Conflict("Este pedido ya fue recibido.");
            }

            foreach (var item in pedido.Items)
            {
                recepciones.TryGetValue(item.Id, out var recepcion);
                var cantidad = recepcion?.CantidadRecibida ?? item.CantidadPedida;
                var nuevoCosto = recepcion?.PrecioCosto;

                item.CantidadRecibida = cantidad;
                if (nuevoCosto.HasValue)
                {
                    item.PrecioCostoUnitario = nuevoCosto.Value;
                }

                // Si el producto se borró mientras el pedido estaba pendiente, el ítem queda solo como historial.
                if (item.ProductoId is int productoId && (cantidad > 0 || nuevoCosto.HasValue))
                {
                    // Suma atómica en la base (StockActual = StockActual + cantidad), como el PATCH de stock:
                    // no pisa un +1/-1 que alguien haga desde otro dispositivo al mismo tiempo.
                    await context.Productos
                        .Where(p => p.Id == productoId)
                        .ExecuteUpdateAsync(s =>
                        {
                            s.SetProperty(p => p.StockActual, p => p.StockActual + cantidad);
                            if (nuevoCosto.HasValue)
                            {
                                s.SetProperty(p => p.PrecioCosto, nuevoCosto.Value);
                            }
                        });
                }
            }

            // El monto pasa de "estimado" a "real": lo que llegó × lo que costó.
            pedido.MontoTotal = pedido.Items.Sum(i => (i.CantidadRecibida ?? 0) * i.PrecioCostoUnitario);
            pedido.Estado = EstadosPedido.Recibido;
            pedido.FechaRecepcion = ahora;

            await context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return NoContent();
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

            // El monto de un pedido armado se calcula desde sus ítems: editarlo a mano lo desincronizaría.
            if (await context.PedidoItems.AnyAsync(i => i.PedidoId == id))
            {
                return BadRequest("Los pedidos armados por productos no se editan a mano.");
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

        /// <summary>
        /// Baja física. Sus ítems se borran en cascada. Ojo: borrar un pedido Recibido NO descuenta el stock
        /// que sumó (la mercadería ya está en el local); para corregir stock está el +1/-1 de Productos.
        /// </summary>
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
