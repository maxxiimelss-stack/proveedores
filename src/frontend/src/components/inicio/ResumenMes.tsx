// Detalle del mes por proveedor: quién se llevó más compras. Los totales están en los KPIs de arriba.
import { ChartNoAxesColumn } from 'lucide-react'
import type { ResultadoApi } from '../../hooks/useApi'
import type { Proveedor } from '../../types'
import { formatearMesAnio, formatearMoneda } from '../../utils/formato'
import { CLASE_TARJETA } from '../ui/estilos'
import { EstadoCargando, EstadoError, EstadoVacio } from '../ui/Estados'

export function ResumenPorProveedor({ estado }: { estado: ResultadoApi<Proveedor[]> }) {
  const { data: proveedores, cargando, error, recargar } = estado

  let contenido
  if (error && !proveedores) {
    contenido = <EstadoError mensaje={error} onReintentar={recargar} />
  } else if (cargando && !proveedores) {
    contenido = <EstadoCargando texto="Cargando el resumen..." />
  } else {
    const ranking = (proveedores ?? []).filter((p) => p.pedidosMes > 0).sort((a, b) => b.montoMes - a.montoMes)
    const maximo = ranking[0]?.montoMes ?? 0
    contenido =
      ranking.length === 0 ? (
        <EstadoVacio icono={ChartNoAxesColumn} titulo="Sin pedidos este mes" descripcion="Cuando cargues pedidos, acá vas a ver cuánto le compraste a cada proveedor." />
      ) : (
        <ul className={`${CLASE_TARJETA} divide-y divide-borde`}>
          {ranking.map((p) => (
            <li key={p.id} className="px-5 py-3.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="min-w-0 truncate text-texto">{p.razonSocial}</p>
                <span className="cifra shrink-0 text-[13px] text-texto">{formatearMoneda(p.montoMes)}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                {/* Barra fina proporcional al proveedor que más se llevó: se compara de un vistazo. */}
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-texto/[0.06]">
                  <div
                    className="h-full rounded-full bg-texto/40"
                    style={{ width: `${maximo > 0 ? Math.max(2, (p.montoMes / maximo) * 100) : 0}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-xs text-texto-3">
                  <span className="cifra">{p.pedidosMes}</span> {p.pedidosMes === 1 ? 'pedido' : 'pedidos'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )
  }

  return (
    <section aria-labelledby="titulo-resumen">
      <div className="mb-4 flex h-6 items-center justify-between gap-3">
        <h2 id="titulo-resumen" className="text-[15px] font-medium tracking-[-0.01em] text-texto">
          Resumen por proveedor
        </h2>
        <span className="text-xs text-texto-3 first-letter:uppercase">{formatearMesAnio()}</span>
      </div>
      {contenido}
    </section>
  )
}
