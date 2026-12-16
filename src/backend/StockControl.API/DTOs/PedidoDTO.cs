namespace StockControl.API.DTOs
{
    public class PedidoDTO
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set;}

        public decimal MontoTotal { get; set; }

        public int ProveedorId { get; set; }

        public string NombreProveedor { get; set; } = null!; 

        /// <summary>"Pendiente" o "Recibido" (ver EstadosPedido).</summary>
        public string Estado { get; set; } = null!;
        public DateTime? FechaRecepcion { get; set; }

        /// <summary>Vacía en los pedidos cargados a mano (solo monto).</summary>
        public List<PedidoItemDTO> Items { get; set; } = [];
    }
}
