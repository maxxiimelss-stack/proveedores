using System.ComponentModel.DataAnnotations;

namespace StockControl.API.DTOs
{
    /// <summary>
    /// Body de POST /api/pedidos/armar. Viaja QUÉ, CUÁNTO, en qué unidad y una nota opcional:
    /// el nombre y el costo de cada producto los toma el backend de la base (el cliente no puede mandar un precio inventado).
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

        // Admite fracciones (0,5 / 0,25). Se redondea a 2 decimales al guardar (columna decimal(10,2)).
        [Range(typeof(decimal), "0.01", "100000", ParseLimitsInInvariantCulture = true, ErrorMessage = "La cantidad debe ser mayor a 0 y menor o igual a {2}.")]
        public decimal Cantidad { get; set; }

        // Null o vacío = sin unidad. NO se completa con la UnidadDefecto del producto: el "—" del front tiene que respetarse.
        [StringLength(30, ErrorMessage = "La unidad debe tener {1} caracteres o menos.")]
        public string? Unidad { get; set; }

        [StringLength(200, ErrorMessage = "La nota debe tener {1} caracteres o menos.")]
        public string? Nota { get; set; }
    }
}
