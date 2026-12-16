// Una fila del historial de cuenta corriente (factura, pago o nota de crédito), al estilo de un resumen bancario.
import { Ban, Banknote, FileMinus, FileText, type LucideIcon } from 'lucide-react'
import type { MovimientoCuentaCorriente, TipoMovimiento } from '../../types'
import { formatearFechaCorta, formatearHora, formatearMoneda } from '../../utils/formato'
import { Boton } from '../ui/Boton'
import { clasesBadge } from '../ui/estilos'

interface MovimientoItemProps {
  movimiento: MovimientoCuentaCorriente
  onAnular: () => void
}

/** Cómo se ve cada tipo. La factura SUMA deuda (+); el pago y la nota de crédito la RESTAN (−). */
const ESTILO: Record<
  TipoMovimiento,
  { icono: LucideIcon; nombre: string; anulado: string; signo: string; tinte: string; monto: string }
> = {
  Factura: { icono: FileText, nombre: 'Factura', anulado: 'Anulada', signo: '+', tinte: 'bg-elevated text-texto-2', monto: 'text-texto' },
  Pago: { icono: Banknote, nombre: 'Pago', anulado: 'Anulado', signo: '−', tinte: 'bg-exito/10 text-exito', monto: 'text-texto' },
  NotaCredito: { icono: FileMinus, nombre: 'Nota de crédito', anulado: 'Anulada', signo: '−', tinte: 'bg-info/10 text-info', monto: 'text-texto' },
}

export function MovimientoItem({ movimiento, onAnular }: MovimientoItemProps) {
  const estilo = ESTILO[movimiento.tipo]
  const Icono = estilo.icono
  const titulo = movimiento.descripcion ?? estilo.nombre

  return (
    <li className="flex items-center gap-3 py-2.5 pr-2 pl-4 transition-colors hover:bg-elevated/50">
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${estilo.tinte} ${movimiento.anulado ? 'opacity-40' : ''}`}>
        <Icono className="size-4" aria-hidden />
      </span>

      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-2 text-sm font-medium ${movimiento.anulado ? 'text-texto-3' : 'text-texto'}`}>
          <span className={`truncate ${movimiento.anulado ? 'line-through' : ''}`}>{titulo}</span>
          {/* Etiqueta aparte para que una nota de crédito no se confunda con plata que salió. */}
          {movimiento.tipo === 'NotaCredito' && !movimiento.anulado && <span className={clasesBadge('info')}>Nota de crédito</span>}
          {movimiento.anulado && <span className={`${clasesBadge('neutro')} no-underline`}>{estilo.anulado}</span>}
        </p>
        <p className="mt-0.5 truncate text-xs text-texto-3 tabular-nums">
          <span className="sr-only">{estilo.nombre}, </span>
          <time dateTime={movimiento.fecha} className="cifra">
            {formatearFechaCorta(movimiento.fecha)} {formatearHora(movimiento.fecha)} h
          </time>
          {movimiento.referencia && <> · {movimiento.referencia}</>}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className={`cifra text-sm font-medium ${movimiento.anulado ? 'text-texto-3 line-through' : estilo.monto}`}>
          {estilo.signo} {formatearMoneda(movimiento.monto)}
        </p>
        {/* El saldo acumulado de un anulado es igual al de la fila anterior: no aporta, se oculta. */}
        {!movimiento.anulado && (
          <p className="mt-0.5 text-xs text-texto-3 tabular-nums">Saldo <span className="cifra">{formatearMoneda(movimiento.saldoAcumulado)}</span></p>
        )}
      </div>

      <div className="flex w-9 shrink-0">
        {!movimiento.anulado && (
          <Boton
            variante="fantasma"
            icono={Ban}
            aria-label={`Anular ${estilo.nombre.toLowerCase()} de ${formatearMoneda(movimiento.monto)}`}
            title="Anular"
            onClick={onAnular}
          />
        )}
      </div>
    </li>
  )
}
