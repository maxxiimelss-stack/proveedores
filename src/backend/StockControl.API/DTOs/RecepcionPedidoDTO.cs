using System.ComponentModel.DataAnnotations;
using StockControl.API.Entidades;
using StockControl.API.Utilidades;

namespace StockControl.API.DTOs
{
    /// <summary>
    /// Lo común a las dos recepciones (de un pedido y directa): IVA y descuento que se aplican al
    /// precio de papel, y qué registrar en la cuenta corriente.
    /// </summary>
    public abstract class RecepcionBaseDTO : IValidatableObject
    {
        /// <summary>0, 10.5 o 21. Solo afecta a los ítems que traen PrecioPapel.</summary>
        public decimal IvaPorcentaje { get; set; }

        [Range(typeof(decimal), "0", "100", ParseLimitsInInvariantCulture = true, ErrorMessage = "El descuento debe estar entre {1} y {2} %.")]
        public decimal DescuentoPorcentaje { get; set; }

        /// <summary>Null = no tocar la cuenta corriente (equivale a RegistrarFactura = false).</summary>
        public RegistroCuentaCorrienteDTO? CuentaCorriente { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if (!CalculadoraCosto.EsIvaValido(IvaPorcentaje))
            {
                yield return new ValidationResult("El IVA debe ser 0, 10,5 o 21 %.", [nameof(IvaPorcentaje)]);
            }
        }
    }

    /// <summary>
    /// "Registrar factura en Cuenta Corriente por este total". Va dentro de la recepción para que
    /// stock, costos, factura y pago se graben en la MISMA transacción.
    /// </summary>
    public class RegistroCuentaCorrienteDTO : IValidatableObject
    {
        public bool RegistrarFactura { get; set; } = true;

        [StringLength(50, ErrorMessage = "El número de comprobante debe tener {1} caracteres o menos.")]
        public string? NumeroComprobante { get; set; }

        /// <summary>Fecha del comprobante. Null = ahora.</summary>
        public DateTime? Fecha { get; set; }

        /// <summary>"Ya abonado / contra boleta": además de la factura registra un pago por el mismo importe.</summary>
        public bool YaAbonado { get; set; }

        [AllowedValues(null, MediosPago.Efectivo, MediosPago.Transferencia,
            ErrorMessage = "El medio de pago debe ser Efectivo o Transferencia.")]
        public string? MedioPago { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if (YaAbonado && !RegistrarFactura)
            {
                yield return new ValidationResult(
                    "Para marcarla como abonada también hay que registrar la factura.", [nameof(YaAbonado)]);
            }
            if (YaAbonado && MedioPago is null)
            {
                yield return new ValidationResult("Elegí con qué se pagó (Efectivo o Transferencia).", [nameof(MedioPago)]);
            }
        }
    }

    /// <summary>
    /// Body de POST /api/pedidos/{id}/recibir. Un ítem que no se mande se toma como
    /// "llegó todo lo pedido, al mismo costo".
    /// </summary>
    public class RecepcionPedidoDTO : RecepcionBaseDTO
    {
        public List<RecepcionItemDTO> Items { get; set; } = [];
    }

    public class RecepcionItemDTO
    {
        public int PedidoItemId { get; set; }

        // Lo que ENTRA AL STOCK, en la unidad del producto. 0 = no llegó. Admite decimales (1,5 kg).
        [Range(typeof(decimal), "0", "100000", ParseLimitsInInvariantCulture = true, ErrorMessage = "La cantidad recibida debe estar entre {1} y {2}.")]
        public decimal CantidadRecibida { get; set; }

        // Opcional: precio unitario tal como figura en el remito (por unidad del producto).
        // Si viene, el costo real = PrecioPapel con IVA y descuento, y se guarda en Producto.PrecioCosto.
        // Si no viene, se mantiene el costo que ya tenía el ítem.
        [Range(typeof(decimal), "0", "9999999999999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "El precio no puede ser negativo.")]
        public decimal? PrecioPapel { get; set; }
    }

    /// <summary>
    /// Body de POST /api/pedidos/recepcion-directa: cargar una boleta que llegó sin pedido previo.
    /// Crea un pedido ya Recibido con estos ítems.
    /// </summary>
    public class RecepcionDirectaDTO : RecepcionBaseDTO
    {
        public int ProveedorId { get; set; }

        [MinLength(1, ErrorMessage = "Agregá al menos un producto.")]
        public List<RecepcionDirectaItemDTO> Items { get; set; } = [];
    }

    public class RecepcionDirectaItemDTO
    {
        public int ProductoId { get; set; }

        // En la unidad del producto (Producto.UnidadDefecto).
        [Range(typeof(decimal), "0.01", "100000", ParseLimitsInInvariantCulture = true, ErrorMessage = "La cantidad debe estar entre {1} y {2}.")]
        public decimal Cantidad { get; set; }

        [Range(typeof(decimal), "0", "9999999999999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "El precio no puede ser negativo.")]
        public decimal? PrecioPapel { get; set; }
    }

    /// <summary>Respuesta de las dos recepciones.</summary>
    public class RecepcionResultadoDTO
    {
        public int PedidoId { get; set; }

        /// <summary>Costo real total de lo recibido (lo que se facturó, si se pidió).</summary>
        public decimal MontoTotal { get; set; }

        /// <summary>Null si no se registró factura (no se pidió o el total fue 0).</summary>
        public int? FacturaId { get; set; }

        /// <summary>Null si no se marcó "ya abonado".</summary>
        public int? PagoId { get; set; }
    }
}
