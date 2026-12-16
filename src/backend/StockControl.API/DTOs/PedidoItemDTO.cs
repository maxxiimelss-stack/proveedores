namespace StockControl.API.DTOs
{
    public class PedidoItemDTO
    {
        public int Id { get; set; }
        /// <summary>Null si el producto se borró después de hacer el pedido.</summary>
        public int? ProductoId { get; set; }
        public string NombreProducto { get; set; } = null!;
        public int CantidadPedida { get; set; }
        public int? CantidadRecibida { get; set; }
        public decimal PrecioCostoUnitario { get; set; }
    }
}
