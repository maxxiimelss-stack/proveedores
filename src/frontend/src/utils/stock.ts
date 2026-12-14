import type { Producto } from '../types'

/** true si el producto está en o por debajo de su mínimo (mismo criterio que GET /productos/bajo-stock). */
export const esBajoStock = (p: Pick<Producto, 'stockActual' | 'stockMinimo'>) => p.stockActual <= p.stockMinimo
