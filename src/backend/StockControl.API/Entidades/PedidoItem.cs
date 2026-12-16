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

        // decimal(10,2): se pueden pedir fracciones (0,5 kg, 1,5 cajón). Va en la Unidad de este ítem.
        [Precision(10, 2)]
        public decimal CantidadPedida { get; set; }

        // Lo que ENTRÓ AL STOCK, en la unidad del producto (Producto.UnidadDefecto).
        // Null mientras el pedido está Pendiente.
        [Precision(10, 2)]
        public decimal? CantidadRecibida { get; set; }

        // Unidad con la que se pidió ("kg", "caja"...). Se precarga con Producto.UnidadDefecto pero
        // se puede cambiar por ítem. Null = sin unidad (se pide por número suelto).
        [StringLength(30)]
        public string? Unidad { get; set; }

        // Aclaración para el proveedor, va entre paréntesis en el mensaje de WhatsApp. Ej: "770g vienen verdad?"
        [StringLength(200)]
        public string? Nota { get; set; }

        // Copia de Producto.PrecioCosto al pedir; si en la recepción vino con aumento, se actualiza al costo real.
        [Precision(18, 2)]
        public decimal PrecioCostoUnitario { get; set; }
    }
}
