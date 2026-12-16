// Fila de 3 KPIs del mismo alto: pedidos del mes, monto del mes y alertas de stock.
// Los totales del mes suman lo que el backend ya calcula por proveedor (pedidosMes / montoMes),
// así coinciden siempre con la pantalla de Proveedores.
import { ArrowRight, Banknote, PackageSearch, ShoppingCart, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ResultadoApi } from '../../hooks/useApi'
import type { Producto, Proveedor } from '../../types'
import { formatearMesAnio, formatearMoneda } from '../../utils/formato'
import { CLASE_TARJETA } from '../ui/estilos'

interface KpisInicioProps {
  proveedores: ResultadoApi<Proveedor[]>
  bajoStock: ResultadoApi<Producto[]>
}

export function KpisInicio({ proveedores, bajoStock }: KpisInicioProps) {
  const lista = proveedores.data
  const totalPedidos = lista?.reduce((suma, p) => suma + p.pedidosMes, 0)
  const totalMonto = lista?.reduce((suma, p) => suma + p.montoMes, 0)
  const alertas = bajoStock.data?.length
  const proveedoresConAlertas = new Set(bajoStock.data?.map((p) => p.proveedorId)).size

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Kpi
        icono={ShoppingCart}
        etiqueta="Pedidos del mes"
        valor={totalPedidos === undefined ? null : String(totalPedidos)}
        error={proveedores.error !== null && !lista}
        pie={<span className="first-letter:uppercase">{formatearMesAnio()}</span>}
      />
      <Kpi
        icono={Banknote}
        etiqueta="Monto total del mes"
        valor={totalMonto === undefined ? null : formatearMoneda(totalMonto)}
        error={proveedores.error !== null && !lista}
        pie="Suma de todos los pedidos del mes"
      />
      <Kpi
        icono={PackageSearch}
        etiqueta="Alertas de stock"
        valor={alertas === undefined ? null : String(alertas)}
        error={bajoStock.error !== null && !bajoStock.data}
        pie={
          alertas ? (
            <Link
              to="/productos?estado=bajo"
              className="group inline-flex items-center gap-1 text-texto-2 transition-colors hover:text-texto"
            >
              En {proveedoresConAlertas} {proveedoresConAlertas === 1 ? 'proveedor' : 'proveedores'}
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ) : (
            'Todo por encima del mínimo'
          )
        }
        marca={alertas ? 'aviso' : undefined}
      />
    </div>
  )
}

interface KpiProps {
  icono: LucideIcon
  etiqueta: string
  /** null = todavía cargando. */
  valor: string | null
  error: boolean
  pie: ReactNode
  /** Punto de color junto a la etiqueta, para llamar la atención sin teñir la cifra. */
  marca?: 'aviso'
}

function Kpi({ icono: Icono, etiqueta, valor, error, pie, marca }: KpiProps) {
  return (
    <div className={`${CLASE_TARJETA} flex flex-col p-5`}>
      <div className="flex items-center justify-between gap-2">
        <p className="etiqueta flex items-center gap-2">
          {marca && <span aria-hidden className="size-1.5 rounded-full bg-aviso" />}
          {etiqueta}
        </p>
        <Icono className="size-4 text-texto-3" strokeWidth={1.75} aria-hidden />
      </div>
      <p className="cifra mt-4 truncate text-2xl font-medium text-texto" aria-busy={valor === null && !error}>
        {error ? <span className="text-texto-3">—</span> : (valor ?? <span className="inline-block h-7 w-24 animate-pulse rounded-md bg-texto/[0.06] align-middle" />)}
      </p>
      <p className="mt-auto pt-3 text-xs text-texto-3">{error ? 'No se pudo cargar' : pie}</p>
    </div>
  )
}
