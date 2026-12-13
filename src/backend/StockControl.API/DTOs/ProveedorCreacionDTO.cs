using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.ComponentModel.DataAnnotations; 

namespace StockControl.API.DTOs
{
    public class ProveedorCreacionDTO
    {
        public int Id { get; set; }

        [Required(ErrorMessage = "El campo {0} es requerido.")] 
        [StringLength(150, ErrorMessage = "El campo {0} debe tener {1} caracteres o menos")]
        public required string RazonSocial { get; set; }

        [Required(ErrorMessage = "El campo {0} es requerido.")] 

         public required string Telefono { get; set; }
        public bool Activo { get; set; } = true; 

    }
}