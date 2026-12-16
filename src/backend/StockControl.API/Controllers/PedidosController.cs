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
                .Include(p => p.Items.OrderBy(i => i.Id)).ThenInclude(i => i.Producto)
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
                .Include(p => p.Items.OrderBy(i => i.Id)).ThenInclude(i => i.Producto)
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

            // Cada renglón tiene su propia unidad y nota: un producto repetido es ambiguo, así que se rechaza.
            var ids = dto.Items.Select(i => i.ProductoId).ToList();
            if (ids.Distinct().Count() != ids.Count)
            {
                return BadRequest("Hay productos repetidos en el pedido.");
            }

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
                Items = dto.Items.Select(i => new PedidoItem
                {
                    ProductoId = i.ProductoId,
                    NombreProducto = productos[i.ProductoId].Nombre,
                    // La columna es decimal(10,2): redondeamos acá para que lo guardado sea exactamente lo que se ve.
                    CantidadPedida = Math.Round(i.Cantidad, 2),
                    Unidad = Unidades.Limpiar(i.Unidad),
                    Nota = string.IsNullOrWhiteSpace(i.Nota) ? null : i.Nota.Trim(),
                    PrecioCostoUnitario = productos[i.ProductoId].PrecioCosto,
                }).ToList(),
            };
            // Estimado: solo los ítems pedidos en la misma unidad en la que está el costo del producto.
            // "2 cajas" × costo por kg sería un número falso, así que esos quedan afuera hasta recibir.
            pedido.MontoTotal = pedido.Items
                .Where(i => Unidades.SonEquivalentes(i.Unidad, productos[i.ProductoId!.Value].UnidadDefecto))
                .Sum(i => i.CantidadPedida * i.PrecioCostoUnitario);

            context.Add(pedido);
            await context.SaveChangesAsync();
            await context.Entry(pedido).Reference(p => p.Proveedor).LoadAsync();

            return CreatedAtRoute("ObtenerPedido", new { id = pedido.Id }, mapper.Map<PedidoDTO>(pedido));
        }

        /// <summary>
        /// Recepción de mercadería: pasa el pedido a Recibido, suma al stock lo que realmente llegó,
        /// calcula el costo real de lo que trae PrecioPapel (con IVA y descuento) y lo guarda en el producto,
        /// y opcionalmente registra la factura (y el pago, si ya se abonó) en la cuenta corriente.
        /// Todo en UNA transacción: o se aplica completo o no se aplica nada.
        /// </summary>
        [HttpPost("{id:int}/recibir")]
        public async Task<ActionResult<RecepcionResultadoDTO>> Recibir(int id, RecepcionPedidoDTO dto)
        {
            var pedido = await context.Pedidos
                // Producto se carga solo para leer su unidad; el stock se actualiza con ExecuteUpdate más abajo.
                .Include(p => p.Items).ThenInclude(i => i.Producto)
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

            // "No lo mandaste = llegó todo" solo vale si se pidió en la misma unidad en que se cuenta el stock.
            // Si se pidieron 2 cajas de un producto que se cuenta en kg, sumar "2" al stock sería un error silencioso.
            var sinConvertir = pedido.Items.FirstOrDefault(i =>
                !recepciones.ContainsKey(i.Id)
                && i.Producto is not null
                && !Unidades.SonEquivalentes(i.Unidad, i.Producto.UnidadDefecto));
            if (sinConvertir is not null)
            {
                return BadRequest(
                    $"Indicá cuánto entra al stock de \"{sinConvertir.NombreProducto}\" " +
                    $"(se pidió en {sinConvertir.Unidad ?? "unidades"} y el stock se cuenta en {sinConvertir.Producto!.UnidadDefecto ?? "unidades"}).");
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
                // Redondeo a 2 decimales: es lo que guardan StockActual y CantidadRecibida (decimal(10,2)).
                var cantidad = Math.Round(recepcion?.CantidadRecibida ?? item.CantidadPedida, 2);
                decimal? nuevoCosto = recepcion?.PrecioPapel is decimal precioPapel
                    ? CalculadoraCosto.CostoReal(precioPapel, dto.IvaPorcentaje, dto.DescuentoPorcentaje)
                    : null;

                item.CantidadRecibida = cantidad;
                if (nuevoCosto.HasValue)
                {
                    item.PrecioCostoUnitario = nuevoCosto.Value;
                }

                // Si el producto se borró mientras el pedido estaba pendiente, el ítem queda solo como historial.
                if (item.ProductoId is int productoId)
                {
                    await SumarStockYCosto(productoId, cantidad, nuevoCosto);
                }
            }

            // El monto pasa de "estimado" a "real": lo que llegó × lo que costó.
            pedido.MontoTotal = CalculadoraCosto.Redondear(pedido.Items.Sum(i => (i.CantidadRecibida ?? 0) * i.PrecioCostoUnitario));
            pedido.Estado = EstadosPedido.Recibido;
            pedido.FechaRecepcion = ahora;

            var (factura, pago) = AgregarMovimientosCuentaCorriente(
                pedido.ProveedorId, pedido.MontoTotal, dto, $"Recepción del pedido #{pedido.Id}");

            await context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return new RecepcionResultadoDTO
            {
                PedidoId = pedido.Id,
                MontoTotal = pedido.MontoTotal,
                FacturaId = factura?.Id,
                PagoId = pago?.Id,
            };
        }

        /// <summary>
        /// Recepción SIN pedido previo: llegó una boleta y se carga directo. Crea un pedido ya Recibido
        /// con sus ítems (queda en el historial y en las métricas del mes), suma stock, actualiza costos
        /// y opcionalmente registra factura/pago. Todo en UNA transacción.
        /// </summary>
        [HttpPost("recepcion-directa")]
        public async Task<ActionResult<RecepcionResultadoDTO>> RecepcionDirecta(RecepcionDirectaDTO dto)
        {
            var existeProveedor = await context.Proveedores
                .AnyAsync(p => p.Id == dto.ProveedorId && p.Activo);

            if (!existeProveedor)
            {
                return BadRequest("El proveedor especificado no existe.");
            }

            var ids = dto.Items.Select(i => i.ProductoId).ToList();
            if (ids.Distinct().Count() != ids.Count)
            {
                return BadRequest("Hay productos repetidos en la recepción.");
            }

            var productos = await context.Productos
                .AsNoTracking()
                .Where(p => ids.Contains(p.Id) && p.ProveedorId == dto.ProveedorId)
                .ToDictionaryAsync(p => p.Id);

            if (productos.Count != ids.Count)
            {
                return BadRequest("Hay productos que no existen o no son de este proveedor.");
            }

            var ahora = DateTime.UtcNow;
            var pedido = new Pedido
            {
                ProveedorId = dto.ProveedorId,
                Fecha = ahora,
                FechaRecepcion = ahora,
                Estado = EstadosPedido.Recibido,
                Items = dto.Items.Select(i =>
                {
                    var producto = productos[i.ProductoId];
                    var cantidad = Math.Round(i.Cantidad, 2);
                    return new PedidoItem
                    {
                        ProductoId = producto.Id,
                        NombreProducto = producto.Nombre,
                        CantidadPedida = cantidad,
                        CantidadRecibida = cantidad,
                        // Se recibe en la unidad en que se cuenta el stock: no hay conversión posible.
                        Unidad = producto.UnidadDefecto,
                        PrecioCostoUnitario = i.PrecioPapel is decimal precioPapel
                            ? CalculadoraCosto.CostoReal(precioPapel, dto.IvaPorcentaje, dto.DescuentoPorcentaje)
                            : producto.PrecioCosto,
                    };
                }).ToList(),
            };
            pedido.MontoTotal = CalculadoraCosto.Redondear(pedido.Items.Sum(i => i.CantidadPedida * i.PrecioCostoUnitario));

            await using var transaccion = await context.Database.BeginTransactionAsync();

            context.Add(pedido);
            // Primer guardado para tener pedido.Id (va en la descripción de la factura).
            await context.SaveChangesAsync();

            foreach (var (item, itemDto) in pedido.Items.Zip(dto.Items))
            {
                await SumarStockYCosto(item.ProductoId!.Value, item.CantidadPedida,
                    itemDto.PrecioPapel.HasValue ? item.PrecioCostoUnitario : null);
            }

            var (factura, pago) = AgregarMovimientosCuentaCorriente(
                dto.ProveedorId, pedido.MontoTotal, dto, $"Recepción directa #{pedido.Id}");

            await context.SaveChangesAsync();
            await transaccion.CommitAsync();

            var resultado = new RecepcionResultadoDTO
            {
                PedidoId = pedido.Id,
                MontoTotal = pedido.MontoTotal,
                FacturaId = factura?.Id,
                PagoId = pago?.Id,
            };
            return CreatedAtRoute("ObtenerPedido", new { id = pedido.Id }, resultado);
        }

        /// <summary>
        /// Suma atómica en la base (StockActual = StockActual + cantidad), como el PATCH de stock:
        /// no pisa un +1/-1 que alguien haga desde otro dispositivo al mismo tiempo.
        /// Si hay costo nuevo, también actualiza Producto.PrecioCosto.
        /// </summary>
        private async Task SumarStockYCosto(int productoId, decimal cantidad, decimal? nuevoCosto)
        {
            if (cantidad <= 0 && !nuevoCosto.HasValue)
            {
                return;
            }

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

        /// <summary>
        /// Puente a la cuenta corriente: agrega (sin guardar) la factura por el total real y, si ya se abonó,
        /// el pago por el mismo importe (saldo de esta compra = 0). Se guardan con el SaveChanges de la
        /// recepción, dentro de su transacción. Con total 0 (no llegó nada) no se registra nada.
        /// </summary>
        private (Factura? factura, Pago? pago) AgregarMovimientosCuentaCorriente(
            int proveedorId, decimal total, RecepcionBaseDTO dto, string descripcion)
        {
            var opciones = dto.CuentaCorriente;
            if (opciones is null || !opciones.RegistrarFactura || total <= 0)
            {
                return (null, null);
            }

            var fecha = opciones.Fecha ?? DateTime.UtcNow;
            var detalle = $"{descripcion} (IVA {dto.IvaPorcentaje:0.##}%, desc. {dto.DescuentoPorcentaje:0.##}%)";

            var factura = new Factura
            {
                ProveedorId = proveedorId,
                Fecha = fecha,
                Monto = total,
                Descripcion = detalle,
                NumeroComprobante = string.IsNullOrWhiteSpace(opciones.NumeroComprobante) ? null : opciones.NumeroComprobante.Trim(),
            };
            context.Add(factura);

            Pago? pago = null;
            if (opciones.YaAbonado)
            {
                pago = new Pago
                {
                    ProveedorId = proveedorId,
                    Fecha = fecha,
                    Monto = total,
                    Observacion = $"Pago contra boleta · {descripcion}",
                    MetodoPago = opciones.MedioPago,
                };
                context.Add(pago);
            }

            return (factura, pago);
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
