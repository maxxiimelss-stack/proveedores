using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using Microsoft.EntityFrameworkCore;
using System.Threading.Tasks;

namespace StockControl.API.Entidades
{
    public class Pedido
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set; } = DateTime.UtcNow;

        [Precision(18,2)]
        public decimal MontoTotal { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor { get; set; } = null!; 
        
    }
}