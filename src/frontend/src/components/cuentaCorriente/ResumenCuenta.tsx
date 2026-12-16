// Las tres cifras de la cuenta corriente: facturado, pagado y saldo. Todas vienen calculadas del backend.
import type { CuentaCorriente } from '../../types'
import { formatearMoneda } from '../../utils/formato'

/** El saldo cambia de etiqueta y color según su signo: así se entiende de un vistazo si debemos o no. */
function describirSaldo(saldo: number) {
  if (saldo > 0) return { etiqueta: 'Saldo pendiente', clase: 'text-marca-400', valor: saldo }
  if (saldo < 0) return { etiqueta: 'Saldo a favor', clase: 'text-emerald-400', valor: -saldo }
  return { etiqueta: 'Saldo', clase: 'text-zinc-50', valor: 0, detalle: 'Al día' }
}

export function ResumenCuenta({ cuenta }: { cuenta: CuentaCorriente }) {
  const saldo = describirSaldo(cuenta.saldo)

  return (
    <dl className="grid grid-cols-1 divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-900 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="px-4 py-3.5">
        <dt className="text-xs text-zinc-500">Total facturado</dt>
        <dd className="mt-0.5 truncate text-lg font-semibold tracking-tight text-zinc-50 tabular-nums">
          {formatearMoneda(cuenta.totalFacturado)}
        </dd>
      </div>
      <div className="px-4 py-3.5">
        <dt className="text-xs text-zinc-500">Total pagado</dt>
        <dd className="mt-0.5 truncate text-lg font-semibold tracking-tight text-zinc-50 tabular-nums">
          {formatearMoneda(cuenta.totalPagado)}
        </dd>
      </div>
      <div className="px-4 py-3.5">
        <dt className="text-xs text-zinc-500">{saldo.etiqueta}</dt>
        <dd className={`mt-0.5 truncate text-2xl font-semibold tracking-tight tabular-nums ${saldo.clase}`}>
          {formatearMoneda(saldo.valor)}
          {saldo.detalle && <span className="ml-2 text-xs font-medium text-zinc-500">{saldo.detalle}</span>}
        </dd>
      </div>
    </dl>
  )
}
