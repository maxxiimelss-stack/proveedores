using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    /// <summary>Una línea de un pedido: qué producto, cuánto se pidió y cuánto llegó.</summary>
    public class PedidoItem
    {
        public int Id { get; set; }

        public int PedidoId { get; set; }
        public Pedido Pedido { get; set; } = null!;

        // Nullable: si el producto se borra, el ítem queda en el historial con el nombre copiado abajo
        // (ProductosController.Delete lo pone en null antes de borrar).
        public int? ProductoId { get; set; }
        public Producto? Producto { get; set; }

        // Copia del nombre al momento de pedir: el historial no cambia si después se renombra o borra el producto.
        [StringLength(100)]
        public required string NombreProducto { get; set; }

        public int CantidadPedida { get; set; }

        // Null mientras el pedido está Pendiente.
        public int? CantidadRecibida { get; set; }

        // Copia de Producto.PrecioCosto al pedir; si en la recepción vino con aumento, se actualiza al costo real.
        [Precision(18, 2)]
        public decimal PrecioCostoUnitario { get; set; }
    }
}
