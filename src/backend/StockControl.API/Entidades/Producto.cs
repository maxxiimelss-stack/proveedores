using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace StockControl.API.Entidades
{
    public class Producto
    {
        public int Id { get; set; }
        
        [Required(ErrorMessage = "El campo {0} es requerido.")] 
        [StringLength(150, ErrorMessage = "El campo {0} debe tener {1} caracteres o menos")]
        public required string  Nombre { get; set; }

        public int StockActual { get; set; }
        public int StockMinimo { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor {get; set; } = null!; 
    }
}