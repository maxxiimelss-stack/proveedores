namespace StockControl.API.DTOs
{
    public class NotaCreditoDTO
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set; }
        public decimal Monto { get; set; }
        public string? Motivo { get; set; }
        public string? NumeroComprobante { get; set; }
        public bool Anulada { get; set; }
        public DateTime? FechaAnulacion { get; set; }
        public int ProveedorId { get; set; }
    }
}
