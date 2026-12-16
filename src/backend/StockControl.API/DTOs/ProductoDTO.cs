namespace StockControl.API.DTOs
{
    public class ProductoDTO
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = null!;
        public decimal StockActual { get; set; }
        public decimal StockMinimo { get; set; }
        public string? UnidadDefecto { get; set; }
        public decimal PrecioCosto { get; set; }
        public int ProveedorId { get; set; }
        public string NombreProveedor { get; set; } = null!;
        public string TelefonoProveedor { get; set; } = null!;
    }
}
