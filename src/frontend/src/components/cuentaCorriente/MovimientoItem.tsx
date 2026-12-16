// Una fila del historial de cuenta corriente (factura o pago), al estilo de un resumen bancario.
import { Ban, Banknote, FileText } from 'lucide-react'
import type { MovimientoCuentaCorriente } from '../../types'
import { formatearFechaCorta, formatearHora, formatearMoneda } from '../../utils/formato'
import { Boton } from '../ui/Boton'

interface MovimientoItemProps {
  movimiento: MovimientoCuentaCorriente
  onAnular: () => void
}

export function MovimientoItem({ movimiento, onAnular }: MovimientoItemProps) {
  const esFactura = movimiento.tipo === 'Factura'
  const Icono = esFactura ? FileText : Banknote
  const titulo = movimiento.descripcion ?? (esFactura ? 'Factura' : 'Pago')
  // La factura SUMA deuda (+) y el pago la RESTA (−).
  const signo = esFactura ? '+' : '−'

  return (
    <li className="flex items-center gap-3 py-2.5 pr-2 pl-4 transition-colors hover:bg-zinc-800/40">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-lg ${
          esFactura ? 'bg-marca-500/10 text-marca-400' : 'bg-emerald-500/10 text-emerald-400'
        } ${movimiento.anulado ? 'opacity-40' : ''}`}
      >
        <Icono className="size-4" aria-hidden />
      </span>

      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-2 text-sm font-medium ${movimiento.anulado ? 'text-zinc-500' : 'text-zinc-100'}`}>
          <span className={`truncate ${movimiento.anulado ? 'line-through' : ''}`}>{titulo}</span>
          {movimiento.anulado && (
            <span className="shrink-0 rounded-md bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 no-underline">
              {esFactura ? 'Anulada' : 'Anulado'}
            </span>
          )}
        </p>
        <p className="mt-0.5 truncate text-xs text-zinc-500 tabular-nums">
          <span className="sr-only">{movimiento.tipo}, </span>
          <time dateTime={movimiento.fecha}>
            {formatearFechaCorta(movimiento.fecha)} {formatearHora(movimiento.fecha)} h
          </time>
          {movimiento.referencia && <> · {movimiento.referencia}</>}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={`text-sm font-semibold tabular-nums ${
            movimiento.anulado ? 'text-zinc-500 line-through' : esFactura ? 'text-zinc-50' : 'text-emerald-400'
          }`}
        >
          {signo} {formatearMoneda(movimiento.monto)}
        </p>
        {/* El saldo acumulado de un anulado es igual al de la fila anterior: no aporta, se oculta. */}
        {!movimiento.anulado && (
          <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">Saldo {formatearMoneda(movimiento.saldoAcumulado)}</p>
        )}
      </div>

      <div className="flex w-9 shrink-0">
        {!movimiento.anulado && (
          <Boton
            variante="fantasma"
            icono={Ban}
            aria-label={`Anular ${esFactura ? 'factura' : 'pago'} de ${formatearMoneda(movimiento.monto)}`}
            title="Anular"
            onClick={onAnular}
          />
        )}
      </div>
    </li>
  )
}
