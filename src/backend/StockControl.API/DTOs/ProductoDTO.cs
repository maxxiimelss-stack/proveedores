using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace StockControl.API.DTOs
{
    public class ProductoDTO
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = null!; 
        public int StockActual { get; set; } 
        public int StockMinimo { get; set; } 
        public int ProveedorId { get; set; } 
        public string NombreProveedor { get; set; } = null!; 


        
    }
}