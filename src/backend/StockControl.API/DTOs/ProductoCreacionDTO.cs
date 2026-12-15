using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace StockControl.API.DTOs
{
    public class ProductoCreacionDTO
    {
        [Required]
        [StringLength(100)]
        public required string  Nombre { get; set; } = null!;

        public int StockActual { get; set; }
        public int StockMinimo { get; set; }

        // 0 = "sin costo cargado" (los productos existentes quedan así tras la migración).
        [Range(typeof(decimal), "0", "9999999999999999.99", ErrorMessage = "El costo no puede ser negativo.")]
        public decimal PrecioCosto { get; set; }

        [Required]
        public int ProveedorID { get; set; }
        
    }
}