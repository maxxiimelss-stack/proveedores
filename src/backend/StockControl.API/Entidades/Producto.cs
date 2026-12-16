using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

namespace StockControl.API.Entidades
{
    public class Producto
    {
        public int Id { get; set; }
        
        [Required(ErrorMessage = "El campo {0} es requerido.")] 
        [StringLength(150, ErrorMessage = "El campo {0} debe tener {1} caracteres o menos")]
        public required string  Nombre { get; set; }

        // decimal(10,2) para mercadería que se maneja en fracciones (1,5 kg, 0,5 cajón).
        // Se cuenta en la UnidadDefecto del producto (o en unidades sueltas si no tiene).
        [Precision(10, 2)]
        public decimal StockActual { get; set; }
        [Precision(10, 2)]
        public decimal StockMinimo { get; set; }

        // Unidad en la que se cuenta y se pide por defecto: "kg", "caja", "atado"... Null = unidades sueltas.
        [StringLength(30)]
        public string? UnidadDefecto { get; set; }

        // Costo unitario ACTUAL. Los registros históricos (Pedido y, en la Fase 3, Factura)
        // guardan su propio monto copiado en ese momento: cambiar este valor no altera el pasado.
        [Precision(18, 2)]
        public decimal PrecioCosto { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor Proveedor {get; set; } = null!; 
    }
}