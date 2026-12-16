using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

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

        // Porcentaje de descuento fijo del proveedor (10 = 10%). Se precarga en la recepción de mercadería.
        [Precision(5, 2)]
        public decimal DescuentoHabitual { get; set; }

        // true = sus listas/remitos vienen NETOS de IVA: en la recepción se precarga IVA 21%.
        public bool PreciosSinIva { get; set; }

        public List<Producto> Productos {get ;set;} = [];
        public List <Pedido> Pedidos {get;set;} = [];

        // Cuenta corriente. El saldo NO se guarda en ninguna columna:
        // se calcula siempre a partir de estas listas (ver CalculadoraCuentaCorriente).
        public List<Factura> Facturas { get; set; } = [];
        public List<Pago> Pagos { get; set; } = [];
        public List<NotaCredito> NotasCredito { get; set; } = [];
    }
}
