using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace StockControl.API.DTOs
{
    public class ProveedorDTO
    {
        public int Id { get; set; }
        public required string RazonSocial { get; set; }
        public bool Activo { get; set; } = true; 

        
    }
}