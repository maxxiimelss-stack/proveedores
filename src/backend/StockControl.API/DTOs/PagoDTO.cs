namespace StockControl.API.DTOs
{
    public class PagoDTO
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set; }
        public decimal Monto { get; set; }
        public string? Observacion { get; set; }
        public string? MetodoPago { get; set; }
        public bool Anulado { get; set; }
        public DateTime? FechaAnulacion { get; set; }
        public int ProveedorId { get; set; }
    }
}
