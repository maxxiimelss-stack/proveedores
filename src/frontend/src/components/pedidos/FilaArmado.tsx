// Un renglón de "Armar pedido": cantidad (acepta 0,5 / 1/2), unidad, nota opcional (💬) y subtotal estimado.
// No guarda estado propio: todo vive en la página, así filtrar o buscar nunca pierde lo cargado.
import { MessageSquareText } from 'lucide-react'
import { PEDIDO_ITEM_NOTA_MAX, type Producto } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { BadgeStock } from '../productos/BadgeStock'
import { CLASE_INPUT } from '../ui/estilos'
import { SelectorUnidad } from './SelectorUnidad'

/** Lo que el usuario cargó en un renglón. Todo string: es lo que manejan los inputs. */
export interface LineaArmado {
  cantidad: string
  /** "" = sin unidad. */
  unidad: string
  nota: string
  notaAbierta: boolean
}

interface FilaArmadoProps {
  producto: Producto
  linea: LineaArmado
  /** Cantidad ya interpretada: null = texto inválido. */
  cantidad: number | null
  /** null = no se puede estimar (unidad distinta a la del costo del producto). */
  subtotal: number | null
  onCambiar: (cambios: Partial<LineaArmado>) => void
}

export function FilaArmado({ producto, linea, cantidad, subtotal, onCambiar }: FilaArmadoProps) {
  const agregado = (cantidad ?? 0) > 0
  const idCantidad = `cantidad-${producto.id}`
  const unidadBase = producto.unidadDefecto

  return (
    <li className={`flex flex-col gap-2 px-4 py-3 transition-colors ${agregado ? 'bg-acento-suave/60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium text-texto">
            <span className="truncate">{producto.nombre}</span>
            <BadgeStock producto={producto} />
          </p>
          <p className="mt-0.5 text-xs text-texto-3 tabular-nums">
            Stock {formatearCantidad(producto.stockActual)}
            {unidadBase && ` ${unidadBase}`} · mín. {formatearCantidad(producto.stockMinimo)} ·{' '}
            {producto.precioCosto > 0
              ? `${formatearMoneda(producto.precioCosto)}${unidadBase ? ` / ${unidadBase}` : ' c/u'}`
              : 'sin costo'}
          </p>
        </div>
        <div className="shrink-0 text-right">
          {subtotal === null && agregado ? (
            // Ej: producto con costo por kg pedido por caja: multiplicar daría un número falso.
            <p className="text-xs font-medium text-aviso" title={`El costo está por ${unidadBase ?? 'unidad'}`}>
              a confirmar
            </p>
          ) : (
            <p className={`text-sm font-semibold tabular-nums ${agregado ? 'text-texto' : 'text-texto-3'}`}>
              {formatearMoneda(subtotal ?? 0)}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={idCantidad} className="sr-only">
          Cantidad de {producto.nombre}
        </label>
        <input
          id={idCantidad}
          // type="text" y no "number": así se puede escribir "0,5" o "1/2" (el parseo está en utils/cantidades.ts).
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`${CLASE_INPUT} w-20 text-right tabular-nums`}
          value={linea.cantidad}
          aria-invalid={cantidad === null || undefined}
          // Al tocar el campo se selecciona el "0": escribir "12" no termina en "012".
          onFocus={(e) => e.target.select()}
          onChange={(e) => onCambiar({ cantidad: e.target.value })}
        />
        <SelectorUnidad
          valor={linea.unidad}
          onCambiar={(unidad) => onCambiar({ unidad })}
          unidadProducto={unidadBase}
          etiqueta={`Unidad de ${producto.nombre}`}
        />
        <button
          type="button"
          onClick={() => onCambiar({ notaAbierta: !linea.notaAbierta })}
          aria-expanded={linea.notaAbierta}
          aria-label={linea.nota.trim() ? `Editar nota de ${producto.nombre}` : `Agregar nota a ${producto.nombre}`}
          title={linea.nota.trim() || 'Agregar nota'}
          className={`grid size-9 shrink-0 place-items-center rounded-lg transition-colors ${
            linea.nota.trim() ? 'bg-acento-suave text-acento-texto' : 'text-texto-3 hover:bg-elevated hover:text-texto'
          }`}
        >
          <MessageSquareText className="size-4" aria-hidden />
        </button>
        {cantidad === null && <span className="text-xs text-peligro">Ej: 2 · 0,5 · 1/2</span>}
      </div>

      {linea.notaAbierta && (
        <input
          aria-label={`Nota para ${producto.nombre}`}
          className={CLASE_INPUT}
          value={linea.nota}
          maxLength={PEDIDO_ITEM_NOTA_MAX}
          placeholder='Ej: "770g vienen verdad?" (va entre paréntesis en el WhatsApp)'
          autoFocus
          onChange={(e) => onCambiar({ nota: e.target.value })}
        />
      )}
    </li>
  )
}
