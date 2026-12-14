using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Controllers
{
    [ApiController]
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
        public async Task<ActionResult<PedidoDTO>> Get (int id)
        {
            var pedidos = await context.Pedidos
                .Include(p => p.Proveedor)
                .FirstOrDefaultAsync(p => p.Id == id && p.Proveedor.Activo);

            if (pedidos is null)
            {
                return NotFound(); 
            } 

            return mapper.Map<PedidoDTO>(pedidos); 
        }

        [HttpPost]
        public async Task<ActionResult<PedidoCreacionDTO>> Post(PedidoCreacionDTO pedidoCreacionDTO)
        {
            var existeProveedor = await context.Proveedores
                .AnyAsync(p => p.Id == pedidoCreacionDTO.ProveedorId && p.Activo);

            if (!existeProveedor)
            {
                return BadRequest("El proveedor especificado no exisee");
            }
            var pedido = mapper.Map<Pedido>(pedidoCreacionDTO); 
            pedido.Fecha = DateTime.Now; 

            context.Add(pedido); 
            await context.SaveChangesAsync(); 

            var pedidoDTO = mapper.Map<PedidoDTO>(pedido); 
            return CreatedAtRoute("ObtenerPedido", new { id = pedido.Id }, pedidoDTO);
            
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult<PedidoCreacionDTO>> Put (int id, PedidoCreacionDTO pediocreacionDTO)
        {
            var existe = await context.Pedidos
                .AnyAsync(e => e.Id == id && e.Proveedor.Activo); 

            if (!existe)
            {
                return NotFound(); 
            }

            var pedido = mapper.Map<PedidoDTO>(pediocreacionDTO);
            pedido.Id = id; 
            context.Update(pedido); 
            await context.SaveChangesAsync(); 

            return NoContent(); 
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult<PedidoCreacionDTO>> Delete (int id)
        {
            var registroEliminado = await context.Pedidos 
                .Where(p => p.Id == id)
                .ExecuteDeleteAsync(); 

            if (registroEliminado == 0)
            {
                return NotFound(); 
            }
            return NoContent(); 
        }
    }
}