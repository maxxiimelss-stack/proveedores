namespace StockControl.API.DTOs
{
    public class ProveedorDTO
    {
        public int Id { get; set; }
        public required string RazonSocial { get; set; }
        public string Telefono { get; set; } = null!;
        public bool EsContraBoleta { get; set; }
        public bool Activo { get; set; } = true;

        /// <summary>Porcentaje de descuento fijo (0 a 100). Se precarga en la recepción.</summary>
        public decimal DescuentoHabitual { get; set; }

        /// <summary>true = sus remitos vienen netos de IVA (la recepción precarga IVA 21%).</summary>
        public bool PreciosSinIva { get; set; }

        // Métricas del mes corriente (UTC)
        public int PedidosMes { get; set; }
        public decimal MontoMes { get; set; }
    }
}
