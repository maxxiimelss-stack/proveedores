// Las cifras de la cuenta corriente: facturado, pagado, notas de crédito y saldo. Todas vienen calculadas
// del backend (Saldo = Facturado − Pagado − Notas de crédito): el front NO recalcula, solo muestra.
import type { CuentaCorriente } from '../../types'
import { formatearMoneda } from '../../utils/formato'

/** El saldo cambia de etiqueta y color según su signo: así se entiende de un vistazo si debemos o no. */
function describirSaldo(saldo: number) {
  if (saldo > 0) return { etiqueta: 'Saldo pendiente', clase: 'text-peligro', valor: saldo }
  if (saldo < 0) return { etiqueta: 'Saldo a favor', clase: 'text-exito', valor: -saldo }
  return { etiqueta: 'Saldo', clase: 'text-exito', valor: 0, detalle: 'Al día' }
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
        <dd className={`mt-0.5 truncate text-2xl font-semibold tracking-tight tabular-nums ${saldo.clase}`}>
          {formatearMoneda(saldo.valor)}
          {saldo.detalle && <span className="ml-2 text-xs font-medium text-texto-3">{saldo.detalle}</span>}
        </dd>
      </div>
    </dl>
  )
}
