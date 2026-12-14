using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace StockControl.API.DTOs
{
    public class PedidoDTO
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set;}

        public decimal MontoTotal { get; set; }

        public int ProveedorId { get; set; }

        public string NombreProveedor { get; set; } = null!; 
        
    }
}