using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;
using StockControl.API.DTOs;
using StockControl.API.Entidades;
using StockControl.API.Utilidades;

namespace StockControl.API.Controllers
{
    [ApiController]
    [Route("api/auth")]
    [Authorize]
    public class AuthController : ControllerBase
    {
        // Hash de una contraseña cualquiera: se verifica contra él cuando el usuario no existe,
        // para que la respuesta tarde lo mismo y no se pueda adivinar qué usernames existen.
        private static readonly string HashFicticio = BCrypt.Net.BCrypt.HashPassword("hash-ficticio-para-timing");

        private readonly ApplicationDbContext context;
        private readonly IMapper mapper;
        private readonly ServicioTokens servicioTokens;

        public AuthController(ApplicationDbContext context, IMapper mapper, ServicioTokens servicioTokens)
        {
            this.context = context;
            this.mapper = mapper;
            this.servicioTokens = servicioTokens;
        }

        [HttpPost("login")]
        [AllowAnonymous]
        [EnableRateLimiting(PoliticasRateLimit.Login)]
        public async Task<ActionResult<RespuestaAutenticacionDTO>> Login(LoginDTO loginDTO)
        {
            var usuario = await context.Usuarios
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Username == loginDTO.Username.Trim());

            var passwordValida = BCrypt.Net.BCrypt.Verify(loginDTO.Password, usuario?.PasswordHash ?? HashFicticio);

            if (usuario is null || !passwordValida)
            {
                // Mensaje genérico: no revelar si falló el usuario o la contraseña.
                return Unauthorized("Usuario o contraseña incorrectos.");
            }

            return servicioTokens.Generar(usuario);
        }

        /// <summary>Datos del usuario del token. Sirve para validar la sesión guardada en el frontend.</summary>
        [HttpGet("yo")]
        public async Task<ActionResult<UsuarioDTO>> Yo()
        {
            if (!int.TryParse(User.FindFirst("sub")?.Value, out var id))
            {
                return Unauthorized();
            }

            var usuario = await context.Usuarios.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
            if (usuario is null)
            {
                return Unauthorized(); // El usuario fue borrado después de emitir el token.
            }

            return mapper.Map<UsuarioDTO>(usuario);
        }

        /// <summary>Alta de usuarios adicionales. Solo un Admin logueado puede crear usuarios.</summary>
        [HttpPost("usuarios")]
        [Authorize(Roles = Roles.Admin)]
        public async Task<ActionResult<UsuarioDTO>> CrearUsuario(UsuarioCreacionDTO dto)
        {
            var username = dto.Username.Trim();
            if (await context.Usuarios.AnyAsync(u => u.Username == username))
            {
                return BadRequest("Ya existe un usuario con ese nombre.");
            }

            var usuario = new Usuario
            {
                Username = username,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                Rol = dto.Rol,
            };
            context.Add(usuario);
            await context.SaveChangesAsync();

            return mapper.Map<UsuarioDTO>(usuario);
        }
    }
}
