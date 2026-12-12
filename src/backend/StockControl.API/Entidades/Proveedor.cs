using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace StockControl.API.Entidades
{
    public class Proveedor
    {
        public int Id { get; set; }

        [Required(ErrorMessage = "El campo {0} es requerido.")] 
        [StringLength(150, ErrorMessage = "El campo {0} debe tener {1} caracteres o menos")]
        public required string RazonSocial { get; set; }

        [Required(ErrorMessage = "El campo {0} es requerido.")] 
        [StringLength(150, ErrorMessage = "El campo {0} debe tener {1} caracteres o menos")]
        public required string Telefono { get; set; }
        public bool EsContraBoleta { get; set; }
        public bool Activo { get; set; } = true; 

        public List<Producto> Productos {get ;set;} = []; 
        public List <Pedido> Pedidos {get;set;} = []; 
        
        

    }
}