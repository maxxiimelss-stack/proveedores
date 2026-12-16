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
  cantidadPedida: number
  /** null mientras el pedido está Pendiente. */
  cantidadRecibida: number | null
  /** Costo unitario al pedir; tras la recepción, el costo real. */
  precioCostoUnitario: number
}

/** Body de POST /api/pedidos/armar (PedidoArmadoCreacionDTO). Nombre y costo los pone el backend. */
export interface PedidoArmadoCreacion {
  proveedorId: number
  items: { productoId: number; cantidad: number }[]
}

/** Body de POST /api/pedidos/{id}/recibir (RecepcionPedidoDTO). */
export interface RecepcionPedido {
  items: {
    pedidoItemId: number
    /** 0 = no llegó. */
    cantidadRecibida: number
    /** Solo si vino con otro costo: también actualiza el PrecioCosto del producto. */
    precioCosto?: number
  }[]
}

/** Límite de cantidad por ítem (Range(1, 100000) en el backend). */
export const PEDIDO_ITEM_CANTIDAD_MAX = 100_000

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
