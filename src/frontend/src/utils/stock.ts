import type { Producto } from '../types'

type ConStock = Pick<Producto, 'stockActual' | 'stockMinimo'>

/**
 * Estado del stock de un producto:
 * - 'sinStock' / 'bajo': ALERTA. Solo si tiene un mínimo configurado (> 0) y está en o por debajo.
 * - 'sinConfigurar': stock 0 pero SIN mínimo. No es alerta: es un producto que todavía no se controla
 *   (pasa mucho al importar un Excel). Se muestra en gris para no llenar la pantalla de rojo.
 * - 'ok': todo bien.
 * `stockCeroEsAlerta`: cuando el usuario filtra a propósito por "stock 0", ahí sí el 0 se marca en rojo.
 */
export type EstadoStock = 'sinStock' | 'bajo' | 'sinConfigurar' | 'ok'

export function estadoStock(p: ConStock, stockCeroEsAlerta = false): EstadoStock {
  if (p.stockMinimo > 0) {
    if (p.stockActual <= 0) return 'sinStock'
    return p.stockActual <= p.stockMinimo ? 'bajo' : 'ok'
  }
  if (p.stockActual <= 0) return stockCeroEsAlerta ? 'sinStock' : 'sinConfigurar'
  return 'ok'
}

/** true si es una alerta de reposición (mismo criterio que GET /productos/bajo-stock: mínimo > 0 y stock ≤ mínimo). */
export const esBajoStock = (p: ConStock) => {
  const estado = estadoStock(p)
  return estado === 'sinStock' || estado === 'bajo'
}
