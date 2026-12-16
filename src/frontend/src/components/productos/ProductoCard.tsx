import { MessageCircle, Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Producto } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { crearLinkWhatsApp, crearMensajePedido } from '../../utils/whatsapp'
import { Boton } from '../ui/Boton'
import { clasesBoton } from '../ui/estilos'
import { estadoStock } from '../../utils/stock'
import { BadgeStock } from './BadgeStock'

interface ProductoCardProps {
  producto: Producto
  /** true mientras hay un PATCH de stock en curso para este producto. */
  actualizandoStock: boolean
  onCambiarStock: (delta: 1 | -1) => void
  onEditar: () => void
  onEliminar: () => void
  /** El usuario filtró por "stock 0": el 0 sin mínimo también se marca como alerta. */
  stockCeroEsAlerta?: boolean
}

export function ProductoCard({
  producto,
  actualizandoStock,
  onCambiarStock,
  onEditar,
  onEliminar,
  stockCeroEsAlerta = false,
}: ProductoCardProps) {
  const estado = estadoStock(producto, stockCeroEsAlerta)
  const alerta = estado === 'sinStock' || estado === 'bajo'
  const botonStock =
    'grid size-9 place-items-center text-texto-2 transition-colors hover:bg-elevated hover:text-texto disabled:pointer-events-none disabled:opacity-30'

  return (
    <li className={`rounded-xl border bg-surface p-4 transition-colors ${alerta ? 'border-peligro/30' : 'border-borde hover:border-borde-fuerte'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-texto">{producto.nombre}</p>
          <p className="mt-0.5 truncate text-[13px] text-texto-3">{producto.nombreProveedor}</p>
          <p className="mt-1 text-[13px] tabular-nums">
            {producto.precioCosto > 0 ? (
              <>
                <span className="text-texto-3">Costo </span>
                <span className="font-medium text-texto">{formatearMoneda(producto.precioCosto)}</span>
              </>
            ) : (
              <span className="text-texto-3">Sin costo cargado</span>
            )}
          </p>
        </div>
        <BadgeStock producto={producto} stockCeroEsAlerta={stockCeroEsAlerta} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center overflow-hidden rounded-lg border border-borde bg-app">
            <button
              type="button"
              className={botonStock}
              aria-label={`Restar 1 a ${producto.nombre}`}
              // Con stock decimal (0,5 kg) restar 1 lo dejaría negativo: el backend lo rechaza, así que ni lo ofrecemos.
              disabled={actualizandoStock || producto.stockActual < 1}
              onClick={() => onCambiarStock(-1)}
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <span
              aria-live="polite"
              aria-label={`Stock actual: ${formatearCantidad(producto.stockActual)} ${producto.unidadDefecto ?? ''}`}
              className={`min-w-11 px-1.5 border-x border-borde text-center text-sm leading-9 font-semibold text-texto tabular-nums transition-opacity ${actualizandoStock ? 'opacity-40' : ''}`}
            >
              {formatearCantidad(producto.stockActual)}
            </span>
            <button
              type="button"
              className={botonStock}
              aria-label={`Sumar 1 a ${producto.nombre}`}
              disabled={actualizandoStock}
              onClick={() => onCambiarStock(1)}
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
          <span className="text-xs text-texto-3 tabular-nums">mín. {formatearCantidad(producto.stockMinimo)}{producto.unidadDefecto && ` ${producto.unidadDefecto}`}</span>
        </div>

        <div className="flex items-center gap-1">
          <a
            href={crearLinkWhatsApp(producto.telefonoProveedor, crearMensajePedido([producto.nombre]))}
            target="_blank"
            rel="noopener noreferrer"
            className={clasesBoton('whatsapp')}
          >
            <MessageCircle className="size-4" aria-hidden />
            Hacer pedido
          </a>
          <Boton variante="fantasma" icono={Pencil} aria-label={`Editar ${producto.nombre}`} onClick={onEditar} />
          <Boton variante="fantasma" icono={Trash2} aria-label={`Eliminar ${producto.nombre}`} onClick={onEliminar} />
        </div>
      </div>
    </li>
  )
}
