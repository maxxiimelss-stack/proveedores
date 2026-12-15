using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using StockControl.API.DTOs;
using StockControl.API.Entidades;

namespace StockControl.API.Utilidades
{
    /// <summary>Genera el JWT firmado para un usuario ya autenticado.</summary>
    public class ServicioTokens
    {
        // Claims con nombres cortos ("name", "role"): el token queda legible y Program.cs
        // configura NameClaimType/RoleClaimType para que [Authorize(Roles = ...)] los reconozca.
        public const string ClaimNombre = "name";
        public const string ClaimRol = "role";

        private readonly OpcionesJwt opciones;

        public ServicioTokens(IOptions<OpcionesJwt> opciones)
        {
            this.opciones = opciones.Value;
        }

        public RespuestaAutenticacionDTO Generar(Usuario usuario)
        {
            var expiracion = DateTime.UtcNow.AddHours(opciones.ExpiracionHoras);
            var llave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(opciones.Clave));

            var descriptor = new SecurityTokenDescriptor
            {
                Issuer = opciones.Emisor,
                Audience = opciones.Audiencia,
                Expires = expiracion,
                SigningCredentials = new SigningCredentials(llave, SecurityAlgorithms.HmacSha256),
                Subject = new ClaimsIdentity(
                [
                    new Claim(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
                    new Claim(ClaimNombre, usuario.Username),
                    new Claim(ClaimRol, usuario.Rol),
                ]),
            };

            return new RespuestaAutenticacionDTO
            {
                Token = new JsonWebTokenHandler().CreateToken(descriptor),
                Expiracion = expiracion,
                Username = usuario.Username,
                Rol = usuario.Rol,
            };
        }
    }
}
