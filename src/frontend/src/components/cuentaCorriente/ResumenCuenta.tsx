// Las cifras de la cuenta corriente: facturado, pagado, notas de crédito y saldo. Todas vienen calculadas
// del backend (Saldo = Facturado − Pagado − Notas de crédito): el front NO recalcula, solo muestra.
import type { CuentaCorriente } from '../../types'
import { formatearMoneda } from '../../utils/formato'
import { clasesBadge } from '../ui/estilos'

/**
 * El monto va SIEMPRE en el color de texto principal (nada de cifras en rojo): el estado lo cuenta
 * una pill discreta al lado. Así la cifra se lee limpia y el color no grita.
 */
function describirSaldo(saldo: number) {
  if (saldo > 0) return { etiqueta: 'Saldo pendiente', valor: saldo, pill: { tono: 'peligro', texto: 'Deuda' } } as const
  if (saldo < 0) return { etiqueta: 'Saldo a favor', valor: -saldo, pill: { tono: 'exito', texto: 'A favor' } } as const
  return { etiqueta: 'Saldo', valor: 0, pill: { tono: 'exito', texto: 'Al día' } } as const
}

export function ResumenCuenta({ cuenta }: { cuenta: CuentaCorriente }) {
  const saldo = describirSaldo(cuenta.saldo)
  const cifras = [
    { etiqueta: 'Total facturado', valor: cuenta.totalFacturado },
    { etiqueta: 'Total pagado', valor: cuenta.totalPagado },
    { etiqueta: 'Notas de crédito', valor: cuenta.totalNotasCredito },
  ]

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-borde bg-borde shadow-sm shadow-sombra lg:grid-cols-4">
      {cifras.map((c) => (
        <div key={c.etiqueta} className="bg-surface px-4 py-3.5">
          <dt className="text-xs text-texto-3">{c.etiqueta}</dt>
          <dd className="mt-0.5 truncate text-lg font-semibold tracking-tight text-texto tabular-nums">{formatearMoneda(c.valor)}</dd>
        </div>
      ))}
      <div className="bg-surface px-4 py-3.5">
        <dt className="text-xs text-texto-3">{saldo.etiqueta}</dt>
        <dd className="mt-0.5 flex items-center gap-2 text-2xl font-semibold tracking-tight text-texto tabular-nums">
          <span className="truncate">{formatearMoneda(saldo.valor)}</span>
          <span className={clasesBadge(saldo.pill.tono)}>{saldo.pill.texto}</span>
        </dd>
      </div>
    </dl>
  )
}
