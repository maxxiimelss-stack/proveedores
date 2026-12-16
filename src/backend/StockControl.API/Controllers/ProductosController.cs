using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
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
    [Route("api/productos")]
    public class ProductosController : ControllerBase
    {
        private readonly ApplicationDbContext context;
        private readonly IMapper mapper;

        public ProductosController(ApplicationDbContext context, IMapper mapper)
        {
            this.context = context;
            this.mapper = mapper;
        }

        [HttpGet]
        public async Task<IEnumerable<ProductoDTO>> Get()
        {
            var productos = await context.Productos
                .Include(p => p.Proveedor)
                .Where(p => p.Proveedor.Activo) 
                .ToListAsync(); 

            return mapper.Map<IEnumerable<ProductoDTO>>(productos); 

        }

        [HttpGet("{id:int}", Name = "ObtenerProducto")]
        public async Task<ActionResult<ProductoDTO>> Get(int id)
        {
            var producto = await context.Productos
                .Include(p => p.Proveedor)
                .FirstOrDefaultAsync(p => p.Id == id && p.Proveedor.Activo); 

            if (producto is null)
            {
                    return NotFound(); 
            }
            
            return mapper.Map<ProductoDTO>(producto); 
        
        }

        [HttpPost]
        public async Task<ActionResult> Post (ProductoCreacionDTO productoCreacionDTO)
        {
            var existeProveedor = await context.Proveedores
                .AnyAsync(p => p.Id == productoCreacionDTO.ProveedorID && p.Activo);

            if (!existeProveedor)
            {
                return BadRequest("El proveedor especificado no existe.");
            }
            var producto = mapper.Map<Producto>(productoCreacionDTO); 
            context.Add(producto);
            await context.SaveChangesAsync();
            await context.Entry(producto).Reference(p => p.Proveedor).LoadAsync();

            var productoDTO = mapper.Map<ProductoDTO>(producto); 
            return CreatedAtRoute("ObtenerProducto", new { id = producto.Id }, productoDTO);
        }

        [HttpPut("{id:int}")] 
        public async Task<ActionResult> Put(int id, ProductoCreacionDTO productoCreacionDTO)
        {
            var existe = await context.Productos.AnyAsync(p => p.Id == id && p.Proveedor.Activo);
            if (!existe)
            {
                return NotFound();
            }
            var producto = mapper.Map<Producto>(productoCreacionDTO); 
            producto.Id = id; 
            context.Update(producto); 
            await context.SaveChangesAsync(); 
            
            return NoContent(); 
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult> Delete (int id)
        {
            // Los pedidos que lo incluían conservan el ítem (con el nombre copiado), pero sin el vínculo:
            // la FK PedidoItem → Producto no tiene cascada en la base (ver ApplicationDbContext).
            await using var transaccion = await context.Database.BeginTransactionAsync();

            await context.PedidoItems
                .Where(i => i.ProductoId == id)
                .ExecuteUpdateAsync(s => s.SetProperty(i => i.ProductoId, (int?)null));

            var registrosActualizados = await context.Productos
                .Where(p => p.Id == id )
                .ExecuteDeleteAsync();
            if (registrosActualizados == 0)
            {
                return NotFound();
            }

            await transaccion.CommitAsync();
            return NoContent();

        }

        [HttpPatch("{id:int}/stock")]
        public async Task<ActionResult> ActualizarStock(int id, ActualizarStockDTO dto)
        {
            // La condición StockActual + Delta >= 0 va en el WHERE para que la validación sea atómica.
            var registrosActualizados = await context.Productos
                .Where(p => p.Id == id && p.Proveedor.Activo && p.StockActual + dto.Delta >= 0)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.StockActual, p => p.StockActual + dto.Delta));

            if (registrosActualizados == 0)
            {
                var existe = await context.Productos.AnyAsync(p => p.Id == id && p.Proveedor.Activo);
                if (!existe)
                {
                    return NotFound();
                }

                return BadRequest("El stock no puede quedar negativo.");
            }

            return NoContent();
        }

        [HttpGet("bajo-stock")]
        public async Task<IEnumerable<ProductoDTO>> GetBajoStock()
        {
            var productos = await context.Productos
                .Include(p => p.Proveedor)
                // Solo los que tienen un mínimo configurado: un producto con mínimo 0 y stock 0 no es una alerta
                // (es "sin configurar"), si no la pantalla de Inicio se llena de rojo con productos que nadie controla.
                .Where(p => p.Proveedor.Activo && p.StockMinimo > 0 && p.StockActual <= p.StockMinimo)
                .ToListAsync();

            return mapper.Map<IEnumerable<ProductoDTO>>(productos);
        }

        
    }
}