// Vista de tabla de Productos (la vista por defecto). Minimalista: sin líneas verticales, filas de ~52 px,
// hover sutil y acciones atenuadas que se encienden al pasar el mouse por la fila.
// La columna Producto se lleva el ancho flexible (nunca se corta el nombre: si no entra, baja de línea);
// las demás tienen ancho fijo. En el celu la tabla scrollea de costado.
import { MessageCircle, Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Producto } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { crearLinkWhatsApp, crearMensajePedido } from '../../utils/whatsapp'
import { CLASE_TARJETA } from '../ui/estilos'
import { BadgeStock } from './BadgeStock'

interface ProductosTablaProps {
  productos: Producto[]
  idsActualizando: ReadonlySet<number>
  stockCeroEsAlerta: boolean
  onCambiarStock: (producto: Producto, delta: 1 | -1) => void
  onEditar: (producto: Producto) => void
  onEliminar: (producto: Producto) => void
}

// disabled SIN pointer-events-none: así se ve el cursor "prohibido" y el botón ocupa su lugar (la columna no baila).
const BOTON_STOCK =
  'grid size-7 place-items-center text-texto-2 transition-colors hover:bg-texto/[0.06] hover:text-texto ' +
  'focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-acento ' +
  'disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent'

const BOTON_ACCION =
  'grid size-8 place-items-center rounded-md text-texto-2 transition-colors hover:bg-texto/[0.06] ' +
  'focus-visible:outline-1 focus-visible:outline-acento'

export function ProductosTabla({
  productos,
  idsActualizando,
  stockCeroEsAlerta,
  onCambiarStock,
  onEditar,
  onEliminar,
}: ProductosTablaProps) {
  // relative: sin esto, el <span sr-only> (position: absolute) del encabezado escapa del scroll horizontal
  // y ensancha TODA la página en el celu (el navegador la muestra alejada).
  return (
    <div className={`${CLASE_TARJETA} relative overflow-x-auto`}>
      <table className="w-full min-w-[920px] text-sm">
        <thead>
          <tr className="border-b border-borde text-left">
            <th scope="col" className="etiqueta min-w-[280px] py-3 pr-3 pl-5">Producto</th>
            <th scope="col" className="etiqueta w-[220px] px-3 py-3">Proveedor</th>
            <th scope="col" className="etiqueta w-[130px] px-3 py-3 text-right">Costo</th>
            <th scope="col" className="etiqueta w-[180px] px-3 py-3">Stock</th>
            <th scope="col" className="etiqueta w-[120px] px-3 py-3">Estado</th>
            <th scope="col" className="w-[120px] py-3 pr-5 pl-3">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {productos.map((producto) => {
            const actualizando = idsActualizando.has(producto.id)
            return (
              <tr key={producto.id} className="group transition-colors hover:bg-elevated/60">
                <td className="py-3 pr-3 pl-5">
                  <p className="leading-snug font-medium text-pretty text-texto">{producto.nombre}</p>
                  <p className="mt-0.5 text-xs text-texto-3">{producto.unidadDefecto ?? 'Sin unidad'}</p>
                </td>
                <td className="px-3 py-3 text-texto-2">
                  <p className="line-clamp-2 leading-snug">{producto.nombreProveedor}</p>
                </td>
                <td className="cifra px-3 py-3 text-right text-[13px] whitespace-nowrap text-texto">
                  {producto.precioCosto > 0 ? formatearMoneda(producto.precioCosto) : <span className="text-texto-3">—</span>}
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-2.5">
                    {/* Stepper completo SIEMPRE (también en 0): la columna queda alineada en todas las filas. */}
                    <div className="inline-flex items-center overflow-hidden rounded-md border border-borde-fuerte">
                      <button
                        type="button"
                        className={BOTON_STOCK}
                        aria-label={`Restar 1 a ${producto.nombre}`}
                        // Con stock decimal (0,5 kg) restar 1 lo dejaría negativo: el backend lo rechaza.
                        disabled={actualizando || producto.stockActual < 1}
                        onClick={() => onCambiarStock(producto, -1)}
                      >
                        <Minus className="size-3" aria-hidden />
                      </button>
                      <span
                        aria-live="polite"
                        aria-label={`Stock actual: ${formatearCantidad(producto.stockActual)}`}
                        className={`cifra min-w-9 border-x border-borde px-1 text-center text-[13px] leading-7 text-texto transition-opacity ${
                          actualizando ? 'opacity-40' : ''
                        }`}
                      >
                        {formatearCantidad(producto.stockActual)}
                      </span>
                      <button
                        type="button"
                        className={BOTON_STOCK}
                        aria-label={`Sumar 1 a ${producto.nombre}`}
                        disabled={actualizando}
                        onClick={() => onCambiarStock(producto, 1)}
                      >
                        <Plus className="size-3" aria-hidden />
                      </button>
                    </div>
                    <span className="text-xs text-texto-3">
                      mín. <span className="cifra">{formatearCantidad(producto.stockMinimo)}</span>
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <BadgeStock producto={producto} mostrarOk stockCeroEsAlerta={stockCeroEsAlerta} />
                </td>
                <td className="py-3 pr-5 pl-3">
                  {/* Atenuadas en reposo; nítidas al pasar por la fila o al llegar con Tab (focus-within). */}
                  <div className="flex items-center justify-end gap-0.5 opacity-45 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
                    <a
                      href={crearLinkWhatsApp(producto.telefonoProveedor, crearMensajePedido([producto.nombre]))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${BOTON_ACCION} hover:text-exito`}
                      aria-label={`Pedido rápido de ${producto.nombre} por WhatsApp`}
                      title="Pedido rápido por WhatsApp"
                    >
                      <MessageCircle className="size-4" aria-hidden />
                    </a>
                    <button
                      type="button"
                      className={`${BOTON_ACCION} hover:text-texto`}
                      aria-label={`Editar ${producto.nombre}`}
                      title="Editar"
                      onClick={() => onEditar(producto)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={`${BOTON_ACCION} hover:text-peligro`}
                      aria-label={`Eliminar ${producto.nombre}`}
                      title="Eliminar"
                      onClick={() => onEliminar(producto)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
