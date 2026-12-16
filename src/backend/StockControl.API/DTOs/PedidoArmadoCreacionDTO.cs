using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    /// <summary>
    /// Body de POST /api/pedidos/armar. Solo viaja QUÉ y CUÁNTO: el nombre y el costo de cada producto
    /// los toma el backend de la base (el cliente no puede mandar un precio inventado).
    /// </summary>
    public class PedidoArmadoCreacionDTO
    {
        [Required]
        public int ProveedorId { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "El pedido tiene que tener al menos un producto.")]
        public List<PedidoItemCreacionDTO> Items { get; set; } = [];
    }

    public class PedidoItemCreacionDTO
    {
        public int ProductoId { get; set; }

        [Range(1, 100_000, ErrorMessage = "La cantidad debe ser un número entero entre {1} y {2}.")]
        public int Cantidad { get; set; }
    }
}
