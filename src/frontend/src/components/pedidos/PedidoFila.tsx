// Una fila de la lista de pedidos. Las acciones cambian según el pedido:
// - Pendiente (armado por productos): Recibir, copiar mensaje de WhatsApp de nuevo, eliminar.
// - Recibido armado: solo eliminar (el monto sale de sus ítems, no se edita a mano).
// - Cargado a mano (sin ítems): editar y eliminar, como siempre.
import { ClipboardCopy, PackageCheck, Pencil, Trash2 } from 'lucide-react'
import type { Pedido } from '../../types'
import { formatearHora, formatearMoneda } from '../../utils/formato'
import { Boton } from '../ui/Boton'

interface PedidoFilaProps {
  pedido: Pedido
  /** Pendientes: muestra la fecha completa (pueden ser de otro día). Historial: solo la hora (ya está agrupado por día). */
  mostrarFecha?: boolean
  onRecibir: () => void
  onCopiar: () => void
  onEditar: () => void
  onEliminar: () => void
}

const fechaHora = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export function PedidoFila({ pedido, mostrarFecha = false, onRecibir, onCopiar, onEditar, onEliminar }: PedidoFilaProps) {
  const pendiente = pedido.estado === 'Pendiente'
  const cantidadItems = pedido.items.length

  return (
    <li className="flex items-center gap-3 py-2.5 pr-2 pl-4 transition-colors hover:bg-zinc-800/40">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium text-zinc-100">
          <span className="truncate">{pedido.nombreProveedor}</span>
          {pendiente && (
            <span className="shrink-0 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-400 ring-1 ring-amber-500/20 ring-inset">
              Pendiente
            </span>
          )}
        </p>
        <p className="mt-0.5 truncate text-xs text-zinc-500 tabular-nums">
          <time dateTime={pedido.fecha}>
            {mostrarFecha ? fechaHora.format(new Date(pedido.fecha)) : formatearHora(pedido.fecha)} h
          </time>
          {cantidadItems > 0 && <> · {cantidadItems} {cantidadItems === 1 ? 'producto' : 'productos'}</>}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-zinc-50 tabular-nums">{formatearMoneda(pedido.montoTotal)}</p>
        {pendiente && <p className="text-[11px] text-zinc-500">estimado</p>}
      </div>

      <div className="flex shrink-0 items-center">
        {pendiente && (
          <>
            <Boton variante="secundario" icono={PackageCheck} onClick={onRecibir} className="mr-1">
              <span className="hidden sm:inline">Recibir</span>
              <span className="sr-only sm:hidden">Recibir mercadería de {pedido.nombreProveedor}</span>
            </Boton>
            <Boton variante="fantasma" icono={ClipboardCopy} aria-label="Copiar mensaje para WhatsApp" title="Copiar para WhatsApp" onClick={onCopiar} />
          </>
        )}
        {cantidadItems === 0 && (
          <Boton variante="fantasma" icono={Pencil} aria-label={`Editar pedido de ${pedido.nombreProveedor}`} onClick={onEditar} />
        )}
        <Boton variante="fantasma" icono={Trash2} aria-label={`Eliminar pedido de ${pedido.nombreProveedor}`} onClick={onEliminar} />
      </div>
    </li>
  )
}
