namespace StockControl.API.DTOs
{
    public class RespuestaAutenticacionDTO
    {
        public required string Token { get; set; }
        public DateTime Expiracion { get; set; }
        public required string Username { get; set; }
        public required string Rol { get; set; }
    }
}
