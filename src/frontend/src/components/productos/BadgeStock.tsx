import type { Producto } from '../../types'
import { esBajoStock } from '../../utils/stock'

/** Badge de alerta en rojo suave: "Sin stock" en 0 (más intenso) o "Bajo stock" si está en o debajo del mínimo. */
export function BadgeStock({ producto }: { producto: Pick<Producto, 'stockActual' | 'stockMinimo'> }) {
  if (!esBajoStock(producto)) return null
  const sinStock = producto.stockActual === 0
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
        sinStock ? 'bg-peligro/15 text-peligro ring-peligro/30' : 'bg-peligro/10 text-peligro ring-peligro/20'
      }`}
    >
      <span aria-hidden className={`size-1.5 rounded-full ${sinStock ? 'bg-peligro' : 'bg-peligro/70'}`} />
      {sinStock ? 'Sin stock' : 'Bajo stock'}
    </span>
  )
}
