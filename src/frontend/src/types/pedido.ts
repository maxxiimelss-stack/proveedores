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
}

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
