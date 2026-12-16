using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    /// <summary>
    /// Body de POST /api/pedidos/{id}/recibir. Un ítem que no se mande se toma como
    /// "llegó todo lo pedido, al mismo costo".
    /// </summary>
    public class RecepcionPedidoDTO
    {
        public List<RecepcionItemDTO> Items { get; set; } = [];
    }

    public class RecepcionItemDTO
    {
        public int PedidoItemId { get; set; }

        // Lo que ENTRA AL STOCK, en la unidad del producto. 0 = no llegó. Admite decimales (1,5 kg).
        [Range(typeof(decimal), "0", "100000", ErrorMessage = "La cantidad recibida debe estar entre {1} y {2}.")]
        public decimal CantidadRecibida { get; set; }

        // Opcional: solo si vino con otro costo. Actualiza también Producto.PrecioCosto.
        [Range(typeof(decimal), "0", "9999999999999999.99", ErrorMessage = "El costo no puede ser negativo.")]
        public decimal? PrecioCosto { get; set; }
    }
}
