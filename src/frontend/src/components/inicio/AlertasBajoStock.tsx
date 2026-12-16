// Alertas de GET /api/productos/bajo-stock, agrupadas por proveedor:
// así un solo mensaje de WhatsApp pide todos los productos faltantes de ese proveedor.
import { ArrowRight, MessageCircle, PackageCheck, PackagePlus, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { useApi } from '../../hooks/useApi'
import { productosService } from '../../services'
import type { Producto } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { crearLinkWhatsApp, crearMensajePedido } from '../../utils/whatsapp'
import { BadgeStock } from '../productos/BadgeStock'
import { CLASE_TARJETA, clasesBoton } from '../ui/estilos'
import { EstadoCargando, EstadoError, EstadoVacio } from '../ui/Estados'

/** Cuántos productos se listan por proveedor: el resto queda en "Ver todos" para que Inicio no sea un listado eterno. */
const MAXIMO_POR_PROVEEDOR = 5

interface GrupoProveedor {
  proveedorId: number
  nombreProveedor: string
  telefonoProveedor: string
  productos: Producto[]
}

/** Equivalente a un `.GroupBy(p => p.ProveedorId)` de LINQ. */
function agruparPorProveedor(productos: Producto[]): GrupoProveedor[] {
  const grupos = new Map<number, GrupoProveedor>()
  for (const producto of productos) {
    const grupo = grupos.get(producto.proveedorId) ?? {
      proveedorId: producto.proveedorId,
      nombreProveedor: producto.nombreProveedor,
      telefonoProveedor: producto.telefonoProveedor,
      productos: [],
    }
    grupo.productos.push(producto)
    grupos.set(producto.proveedorId, grupo)
  }
  // Primero los proveedores con más productos en falta.
  return [...grupos.values()].sort((a, b) => b.productos.length - a.productos.length)
}

export function AlertasBajoStock() {
  const { data: productos, cargando, error, recargar } = useApi(productosService.getBajoStock)

  let contenido
  if (error && !productos) {
    contenido = <EstadoError mensaje={error} onReintentar={recargar} />
  } else if (cargando && !productos) {
    contenido = <EstadoCargando texto="Buscando productos con bajo stock..." />
  } else if (!productos || productos.length === 0) {
    contenido = (
      <EstadoVacio
        icono={PackageCheck}
        titulo="Todo en orden"
        descripcion="Ningún producto está por debajo de su stock mínimo."
      />
    )
  } else {
    contenido = (
      <div className="grid gap-3 xl:grid-cols-2">
        {agruparPorProveedor(productos).map((grupo) => (
          <article key={grupo.proveedorId} className={`${CLASE_TARJETA} flex flex-col overflow-hidden`}>
            <header className="flex items-center justify-between gap-3 border-b border-borde px-4 py-3">
              <h3 className="truncate text-sm font-semibold text-texto">{grupo.nombreProveedor}</h3>
              <span className="shrink-0 text-xs text-texto-3 tabular-nums">
                {grupo.productos.length} {grupo.productos.length === 1 ? 'producto' : 'productos'}
              </span>
            </header>
            <ul className="flex-1 divide-y divide-borde">
              {grupo.productos.slice(0, MAXIMO_POR_PROVEEDOR).map((producto) => (
                <li key={producto.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-texto">{producto.nombre}</p>
                    <p className="mt-0.5 text-xs text-texto-3 tabular-nums">
                      Stock {formatearCantidad(producto.stockActual)} · mínimo {formatearCantidad(producto.stockMinimo)}{producto.unidadDefecto && ` ${producto.unidadDefecto}`}
                    </p>
                  </div>
                  <BadgeStock producto={producto} />
                </li>
              ))}
            </ul>
            {grupo.productos.length > MAXIMO_POR_PROVEEDOR && (
              <Link
                to={`/productos?estado=bajo&proveedor=${grupo.proveedorId}`}
                className="group flex items-center justify-between gap-2 border-t border-borde px-4 py-2.5 text-[13px] font-medium text-texto-2 transition-colors hover:bg-elevated/50 hover:text-texto"
              >
                <span className="tabular-nums">
                  {grupo.productos.length - MAXIMO_POR_PROVEEDOR} más de {grupo.nombreProveedor}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  Ver todos <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            )}
            <div className="grid grid-cols-2 gap-2 border-t border-borde p-3">
              {/* Atajo a "Armar pedido" con el proveedor ya elegido y sus faltantes precargados. */}
              <Link to={`/pedidos/armar?proveedorId=${grupo.proveedorId}`} className={clasesBoton('primario')}>
                <PackagePlus className="size-4" aria-hidden />
                Armar pedido
              </Link>
              <a
                href={crearLinkWhatsApp(
                  grupo.telefonoProveedor,
                  crearMensajePedido(grupo.productos.map((p) => p.nombre)),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={clasesBoton('whatsapp')}
              >
                <MessageCircle className="size-4" aria-hidden />
                WhatsApp
              </a>
            </div>
          </article>
        ))}
      </div>
    )
  }

  return (
    <section aria-labelledby="titulo-alertas">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="titulo-alertas" className="flex items-center gap-2 text-[15px] font-semibold text-texto">
          <TriangleAlert className="size-4 text-peligro" aria-hidden />
          Alertas de bajo stock
          {productos && productos.length > 0 && (
            <span className="rounded-md bg-peligro/10 px-1.5 py-0.5 text-xs font-semibold text-peligro tabular-nums ring-1 ring-peligro/20 ring-inset">
              {productos.length}
            </span>
          )}
        </h2>
        {productos && productos.length > 0 && (
          <Link
            to="/productos?estado=bajo"
            className="group flex shrink-0 items-center gap-1 text-sm font-medium text-texto-2 transition-colors hover:text-texto"
          >
            Ver todos <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </div>
      {contenido}
    </section>
  )
}
