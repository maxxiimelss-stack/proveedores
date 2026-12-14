namespace StockControl.API.DTOs
{
    public class ProveedorDTO
    {
        public int Id { get; set; }
        public required string RazonSocial { get; set; }
        public string Telefono { get; set; } = null!;
        public bool EsContraBoleta { get; set; }
        public bool Activo { get; set; } = true;

        // Métricas del mes corriente (UTC)
        public int PedidosMes { get; set; }
        public decimal MontoMes { get; set; }
    }
}
