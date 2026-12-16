using System.Data;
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
    /// Gestión interna de usuarios. No hay registro público: solo un usuario logueado puede crear otros.
    /// Todos tienen los mismos permisos (rol Admin). Nunca se devuelve PasswordHash: siempre UsuarioDTO.
    /// </summary>
    [ApiController]
    [Route("api/usuarios")]
    [Authorize]
    public class UsuariosController : ControllerBase
    {
        private readonly ApplicationDbContext context;
        private readonly IMapper mapper;

        public UsuariosController(ApplicationDbContext context, IMapper mapper)
        {
            this.context = context;
            this.mapper = mapper;
        }

        [HttpGet]
        public async Task<ActionResult<List<UsuarioDTO>>> Get()
        {
            var usuarios = await context.Usuarios.AsNoTracking().OrderBy(u => u.Username).ToListAsync();
            return mapper.Map<List<UsuarioDTO>>(usuarios);
        }

        [HttpGet("{id:int}", Name = "ObtenerUsuario")]
        public async Task<ActionResult<UsuarioDTO>> Get(int id)
        {
            var usuario = await context.Usuarios.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
            return usuario is null ? NotFound() : mapper.Map<UsuarioDTO>(usuario);
        }

        [HttpPost]
        public async Task<ActionResult<UsuarioDTO>> Post(CrearUsuarioDTO dto)
        {
            var username = dto.Username.Trim();

            // Sin distinguir mayúsculas: "Maxi" y "maxi" serían el mismo usuario para cualquier persona.
            var clave = username.ToLower();
            if (await context.Usuarios.AnyAsync(u => u.Username.ToLower() == clave))
            {
                return BadRequest("Ya existe un usuario con ese nombre.");
            }

            var usuario = new Usuario
            {
                Username = username,
                PasswordHash = Contrasenias.Hashear(dto.Password),
                Rol = Roles.Admin,
            };
            context.Add(usuario);

            try
            {
                await context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // Dos altas simultáneas con el mismo nombre: el índice único de la base frena la segunda.
                return BadRequest("Ya existe un usuario con ese nombre.");
            }

            return CreatedAtRoute("ObtenerUsuario", new { id = usuario.Id }, mapper.Map<UsuarioDTO>(usuario));
        }

        [HttpPut("{id:int}/password")]
        public async Task<ActionResult> CambiarPassword(int id, CambiarPasswordDTO dto)
        {
            var usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.Id == id);
            if (usuario is null)
            {
                return NotFound();
            }

            usuario.PasswordHash = Contrasenias.Hashear(dto.Password);
            await context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult> Delete(int id)
        {
            // El id sale del JWT (claim "sub"), no del body: no se puede falsificar desde el front.
            if (User.ObtenerUsuarioId() == id)
            {
                return BadRequest("No podés eliminar tu propio usuario.");
            }

            // Serializable: el conteo y el borrado se hacen "de una". Si dos personas borran a la vez,
            // la base no deja que ambas vean "quedan 2" y terminen dejando el sistema sin usuarios.
            await using var transaccion = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

            var usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.Id == id);
            if (usuario is null)
            {
                return NotFound();
            }

            if (await context.Usuarios.CountAsync() <= 1)
            {
                return BadRequest("No se puede eliminar el único usuario del sistema.");
            }

            context.Remove(usuario);
            await context.SaveChangesAsync();
            await transaccion.CommitAsync();
            return NoContent();
        }
    }
}
