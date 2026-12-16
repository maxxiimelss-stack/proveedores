import type { Producto } from '../../types'
import { estadoStock, type EstadoStock } from '../../utils/stock'
import { clasesBadge, type TonoBadge } from '../ui/estilos'

interface BadgeStockProps {
  producto: Pick<Producto, 'stockActual' | 'stockMinimo'>
  /** Mostrar también el estado "OK" (en la tabla, la columna Estado siempre tiene algo). */
  mostrarOk?: boolean
  /** El usuario filtró por "stock 0": ahí el 0 sin mínimo también se marca como alerta. */
  stockCeroEsAlerta?: boolean
}

const ESTILOS: Record<EstadoStock, { tono: TonoBadge; texto: string; ayuda?: string }> = {
  sinStock: { tono: 'peligro', texto: 'Sin stock' },
  bajo: { tono: 'aviso', texto: 'Bajo stock' },
  sinConfigurar: { tono: 'neutro', texto: 'Stock 0', ayuda: 'Sin stock mínimo configurado: no genera alertas.' },
  ok: { tono: 'exito', texto: 'OK' },
}

/** Pill de estado del stock. Coral solo para lo crítico (sin stock), ámbar para bajo stock; el resto, tonos calmos. */
export function BadgeStock({ producto, mostrarOk = false, stockCeroEsAlerta = false }: BadgeStockProps) {
  const estado = estadoStock(producto, stockCeroEsAlerta)
  if (estado === 'ok' && !mostrarOk) return null
  const { tono, texto, ayuda } = ESTILOS[estado]
  return (
    <span className={clasesBadge(tono)} title={ayuda}>
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {texto}
    </span>
  )
}
