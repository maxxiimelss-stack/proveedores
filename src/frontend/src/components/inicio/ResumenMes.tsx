// Métricas del mes: suma los `pedidosMes` y `montoMes` que el backend ya calcula por proveedor.
// Así los totales coinciden siempre con lo que se ve en la pantalla de Proveedores.
import { Banknote, ShoppingCart, type LucideIcon } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { proveedoresService } from '../../services'
import { formatearMesAnio, formatearMoneda } from '../../utils/formato'
import { CLASE_TARJETA } from '../ui/estilos'
import { EstadoCargando, EstadoError } from '../ui/Estados'

function Metrica({ icono: Icono, etiqueta, valor }: { icono: LucideIcon; etiqueta: string; valor: string }) {
  return (
    <div className={`${CLASE_TARJETA} p-5`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-zinc-400">{etiqueta}</p>
        <Icono className="size-4 text-zinc-500" aria-hidden />
      </div>
      <p className="mt-3 truncate text-2xl font-semibold tracking-tight text-zinc-50 tabular-nums sm:text-3xl">{valor}</p>
    </div>
  )
}

export function ResumenMes() {
  const { data: proveedores, cargando, error, recargar } = useApi(proveedoresService.getAll)

  if (error && !proveedores) return <EstadoError mensaje={error} onReintentar={recargar} />
  if (cargando && !proveedores) return <EstadoCargando texto="Cargando métricas..." />

  const lista = proveedores ?? []
  const totalPedidos = lista.reduce((suma, p) => suma + p.pedidosMes, 0)
  const totalMonto = lista.reduce((suma, p) => suma + p.montoMes, 0)
  const ranking = lista.filter((p) => p.pedidosMes > 0).sort((a, b) => b.montoMes - a.montoMes)

  return (
    <section aria-labelledby="titulo-resumen">
      <h2 id="titulo-resumen" className="mb-4 text-[15px] font-semibold text-zinc-100 first-letter:uppercase">
        {formatearMesAnio()}
      </h2>

      {/* Celu chico: apiladas (los montos grandes no entran en media pantalla). Desde sm: lado a lado.
          PC: columna lateral angosta, otra vez una debajo de la otra. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <Metrica icono={ShoppingCart} etiqueta="Pedidos del mes" valor={String(totalPedidos)} />
        <Metrica icono={Banknote} etiqueta="Monto total" valor={formatearMoneda(totalMonto)} />
      </div>

      {ranking.length > 0 && (
        <div className={`${CLASE_TARJETA} mt-3`}>
          <p className="border-b border-zinc-800 px-4 py-3 text-[13px] font-medium text-zinc-400">Por proveedor</p>
          <ul className="divide-y divide-zinc-800/70">
            {ranking.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-zinc-200">{p.razonSocial}</p>
                  <p className="text-xs text-zinc-500 tabular-nums">
                    {p.pedidosMes} {p.pedidosMes === 1 ? 'pedido' : 'pedidos'}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-zinc-100 tabular-nums">{formatearMoneda(p.montoMes)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
