// Espejo de los DTOs de Pedidos del backend (StockControl.API/DTOs).

/** Lo que devuelven GET /api/pedidos (ya ordenado por fecha descendente) y GET /api/pedidos/{id} (PedidoDTO). */
export interface Pedido {
  id: number
  /**
   * Fecha en UTC como string ISO. El servicio la normaliza para que siempre termine en "Z",
   * así `new Date(pedido.fecha)` la convierte bien a la hora local del navegador.
   */
  fecha: string
  montoTotal: number
  proveedorId: number
  nombreProveedor: string
  /** Los pedidos cargados a mano nacen Recibido; los armados por productos, Pendiente. */
  estado: EstadoPedido
  /** ISO en UTC, null mientras está Pendiente. */
  fechaRecepcion: string | null
  /** Vacía en los pedidos cargados a mano (solo monto). */
  items: PedidoItem[]
}

export type EstadoPedido = 'Pendiente' | 'Recibido'

/** Una línea de un pedido armado (PedidoItemDTO). */
export interface PedidoItem {
  id: number
  /** null si el producto se borró después de hacer el pedido. */
  productoId: number | null
  /** Copia del nombre al momento de pedir. */
  nombreProducto: string
  /** Hasta 2 decimales (0.5, 1.25...), en `unidad`. */
  cantidadPedida: number
  /** Lo que entró al stock, en `unidadProducto`. null mientras el pedido está Pendiente. */
  cantidadRecibida: number | null
  /** Unidad con la que se pidió. null = sin unidad. */
  unidad: string | null
  /** Aclaración para el proveedor (va entre paréntesis en el WhatsApp). */
  nota: string | null
  /** Unidad ACTUAL del producto, en la que se cuenta el stock. null = unidades sueltas o producto borrado. */
  unidadProducto: string | null
  /** Costo unitario (por unidad del producto) al pedir; tras la recepción, el costo real. */
  precioCostoUnitario: number
}

/** Body de POST /api/pedidos/armar (PedidoArmadoCreacionDTO). Nombre y costo los pone el backend. */
export interface PedidoArmadoCreacion {
  proveedorId: number
  items: {
    productoId: number
    /** Mayor a 0, hasta 2 decimales. */
    cantidad: number
    /** null = sin unidad ("—"). El backend NO la completa con la del producto. */
    unidad: string | null
    nota?: string
  }[]
}

/** Alícuotas de IVA admitidas en la recepción (CalculadoraCosto.AlicuotasIva en C#). */
export const ALICUOTAS_IVA = [0, 10.5, 21] as const
export type AlicuotaIva = (typeof ALICUOTAS_IVA)[number]

/** "Registrar factura en Cuenta Corriente por este total" (RegistroCuentaCorrienteDTO). */
export interface RegistroCuentaCorriente {
  registrarFactura: boolean
  numeroComprobante?: string
  /** ISO en UTC. Sin fecha = ahora. */
  fecha?: string
  /** "Ya abonado / contra boleta": registra también el pago por el mismo importe (saldo de la compra = 0). */
  yaAbonado: boolean
  /** Obligatorio si yaAbonado. */
  medioPago?: 'Efectivo' | 'Transferencia'
}

/** Lo común a las dos recepciones (RecepcionBaseDTO). */
interface RecepcionBase {
  ivaPorcentaje: AlicuotaIva
  /** 0 a 100. */
  descuentoPorcentaje: number
  cuentaCorriente?: RegistroCuentaCorriente
}

/** Body de POST /api/pedidos/{id}/recibir (RecepcionPedidoDTO). */
export interface RecepcionPedido extends RecepcionBase {
  items: {
    pedidoItemId: number
    /** Lo que entra al stock, en la unidad del producto. 0 = no llegó. Admite decimales. */
    cantidadRecibida: number
    /** Precio unitario del remito. Si va, el backend calcula el costo real (IVA y descuento) y actualiza el producto. */
    precioPapel?: number
  }[]
}

/** Body de POST /api/pedidos/recepcion-directa (RecepcionDirectaDTO): boleta sin pedido previo. */
export interface RecepcionDirecta extends RecepcionBase {
  proveedorId: number
  items: {
    productoId: number
    /** Mayor a 0, en la unidad del producto. */
    cantidad: number
    precioPapel?: number
  }[]
}

/** Respuesta de las dos recepciones (RecepcionResultadoDTO). */
export interface RecepcionResultado {
  pedidoId: number
  /** Costo real total de lo recibido. */
  montoTotal: number
  /** null si no se registró factura. */
  facturaId: number | null
  /** null si no se marcó "ya abonado". */
  pagoId: number | null
}

/** Límites del backend para cada ítem. */
export const PEDIDO_ITEM_NOTA_MAX = 200
export const UNIDAD_MAX = 30

/** Body de POST /api/pedidos y PUT /api/pedidos/{id} (PedidoCreacionDTO). */
export interface PedidoCreacion {
  /** Debe ser mayor a 0 (Range(0.01, ...) en el backend). */
  montoTotal: number
  /** Requerido: id de un proveedor activo. */
  proveedorId: number
  /**
   * Opcional, ISO en UTC. Si no se envía: en el alta el backend usa DateTime.UtcNow
   * y en la edición conserva la fecha que ya tenía.
   */
  fecha?: string
}

export const PEDIDO_MONTO_MINIMO = 0.01
