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

        // Hasta 2 decimales (decimal(10,2)): 1,5 kg, 0,25 cajón...
        [Range(typeof(decimal), "0", "99999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "El stock actual no puede ser negativo.")]
        public decimal StockActual { get; set; }

        [Range(typeof(decimal), "0", "99999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "El stock mínimo no puede ser negativo.")]
        public decimal StockMinimo { get; set; }

        // Opcional: vacío = el producto se cuenta y se pide por unidades sueltas.
        [StringLength(30, ErrorMessage = "La unidad debe tener {1} caracteres o menos.")]
        public string? UnidadDefecto { get; set; }

        // 0 = "sin costo cargado" (los productos existentes quedan así tras la migración).
        [Range(typeof(decimal), "0", "9999999999999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "El costo no puede ser negativo.")]
        public decimal PrecioCosto { get; set; }

        [Required]
        public int ProveedorID { get; set; }
        
    }
}