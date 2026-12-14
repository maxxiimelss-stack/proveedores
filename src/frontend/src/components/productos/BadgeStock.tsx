import type { Producto } from '../../types'
import { esBajoStock } from '../../utils/stock'

/** Badge de alerta en rojo suave: "Sin stock" en 0 (más intenso) o "Bajo stock" si está en o debajo del mínimo. */
export function BadgeStock({ producto }: { producto: Pick<Producto, 'stockActual' | 'stockMinimo'> }) {
  if (!esBajoStock(producto)) return null
  const sinStock = producto.stockActual === 0
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
        sinStock ? 'bg-red-500/15 text-red-300 ring-red-500/30' : 'bg-red-500/10 text-red-400 ring-red-500/20'
      }`}
    >
      <span aria-hidden className={`size-1.5 rounded-full ${sinStock ? 'bg-red-400' : 'bg-red-400/70'}`} />
      {sinStock ? 'Sin stock' : 'Bajo stock'}
    </span>
  )
}
