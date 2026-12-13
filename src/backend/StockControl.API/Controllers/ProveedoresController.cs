using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.Entidades; 
using StockControl.API.DTOs; 

namespace StockControl.API.Controllers
{

    [ApiController]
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
            
            return mapper.Map<IEnumerable<ProveedorDTO>>(proveedores); 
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

            return mapper.Map<ProveedorDTO>(proveedor);
        }

        [HttpPost]
        public async Task<ActionResult> Post (ProveedorCreacionDTO proveedorCreacionDTO)
        {
            var proveedor = mapper.Map<Proveedor>(proveedorCreacionDTO); 
            context.Add(proveedor); 
            await context.SaveChangesAsync(); 

            var proveedorDTO = mapper.Map<ProveedorDTO>(proveedor); 
            return CreatedAtRoute("ObtenerProveedor", new { id = proveedor.Id }, proveedorDTO);
        }

        [HttpPut("{id:int}")] 
        public async Task<ActionResult> Put(int id, ProveedorCreacionDTO proveedorCreaciondto)
        {
            var existe = await context.Proveedores.AnyAsync(p => p.Id == id && p.Activo);
            if (!existe)
            {
                return NotFound();
            }
            var proveedor = mapper.Map<Proveedor>(proveedorCreaciondto); 
            proveedor.Id = id; 
            context.Update(proveedor); 
            await context.SaveChangesAsync(); 
            
            return NoContent(); 
        }



        [HttpDelete("{id:int}")]
        public async Task<ActionResult> Delete (int id)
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
    }
}