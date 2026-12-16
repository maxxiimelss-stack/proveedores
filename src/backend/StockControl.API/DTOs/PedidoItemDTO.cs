namespace StockControl.API.DTOs
{
    public class PedidoItemDTO
    {
        public int Id { get; set; }
        /// <summary>Null si el producto se borró después de hacer el pedido.</summary>
        public int? ProductoId { get; set; }
        public string NombreProducto { get; set; } = null!;
        public decimal CantidadPedida { get; set; }
        public decimal? CantidadRecibida { get; set; }
        /// <summary>Unidad con la que se pidió. Null = sin unidad.</summary>
        public string? Unidad { get; set; }
        public string? Nota { get; set; }
        /// <summary>
        /// Unidad ACTUAL del producto (en la que se cuenta el stock). Si difiere de Unidad,
        /// en la recepción hay que convertir (ej: se pidieron 2 cajas, entran 20 kg).
        /// </summary>
        public string? UnidadProducto { get; set; }
        public decimal PrecioCostoUnitario { get; set; }
    }
}
