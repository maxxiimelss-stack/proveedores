using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;

namespace StockControl.API.Utilidades
{
    public static class ClaimsUsuario
    {
        /// <summary>Id del usuario logueado, leído del claim "sub" del JWT (ver ServicioTokens). Null si no viene.</summary>
        public static int? ObtenerUsuarioId(this ClaimsPrincipal usuario) =>
            int.TryParse(usuario.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id) ? id : null;
    }
}
