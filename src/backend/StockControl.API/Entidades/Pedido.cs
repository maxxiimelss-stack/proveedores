using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    public class Pedido
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set; } = DateTime.UtcNow;

        // Pedido armado por ítems: costo ESTIMADO mientras está Pendiente y costo REAL una vez Recibido.
        // Pedido cargado a mano (sin ítems, el flujo original): el monto que se escribió.
        [Precision(18,2)]
        public decimal MontoTotal { get; set; }

        // String y no enum para que en la base se lea "Pendiente"/"Recibido" (ver EstadosPedido).
        // Default Recibido: los pedidos cargados a mano registran compras que ya llegaron.
        [StringLength(20)]
        public string Estado { get; set; } = EstadosPedido.Recibido;

        public DateTime? FechaRecepcion { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor { get; set; } = null!;

        // Vacía en los pedidos cargados a mano.
        public List<PedidoItem> Items { get; set; } = [];
    }

    public static class EstadosPedido
    {
        public const string Pendiente = "Pendiente";
        public const string Recibido = "Recibido";
    }
}
