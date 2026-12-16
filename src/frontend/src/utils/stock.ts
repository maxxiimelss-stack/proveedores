import type { Producto } from '../types'

/** true si el producto está en o por debajo de su mínimo (mismo criterio que GET /productos/bajo-stock). */
export const esBajoStock = (p: Pick<Producto, 'stockActual' | 'stockMinimo'>) => p.stockActual <= p.stockMinimo

/**
 * Cantidad sugerida al armar un pedido: lo necesario para llegar al DOBLE del mínimo
 * (así no vuelve a saltar la alerta apenas se vende una unidad). Siempre al menos 1.
 * Ej: mínimo 10, stock 3 → 20 − 3 = 17. Si la regla no te cierra, se cambia solo acá.
 */
export const cantidadSugerida = (p: Pick<Producto, 'stockActual' | 'stockMinimo'>) =>
  Math.max(1, p.stockMinimo * 2 - p.stockActual)
