namespace StockControl.API.DTOs
{
    // Nunca exponer PasswordHash: por eso hay un DTO de salida aparte de la entidad.
    public class UsuarioDTO
    {
        public int Id { get; set; }
        public string Username { get; set; } = null!;
        public string Rol { get; set; } = null!;
    }
}
