// Vista de tabla compacta (estilo SaaS) de Productos: filas de ~48 px, sin líneas verticales y con
// hover sutil. Es la vista por defecto: con cientos de productos importados, entra mucho más en pantalla.
// En el celu la tabla scrollea de costado y las columnas secundarias se esconden.
import { MessageCircle, Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Producto } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { crearLinkWhatsApp, crearMensajePedido } from '../../utils/whatsapp'
import { Boton } from '../ui/Boton'
import { CLASE_TARJETA, clasesBoton } from '../ui/estilos'
import { BadgeStock } from './BadgeStock'

interface ProductosTablaProps {
  productos: Producto[]
  idsActualizando: ReadonlySet<number>
  stockCeroEsAlerta: boolean
  onCambiarStock: (producto: Producto, delta: 1 | -1) => void
  onEditar: (producto: Producto) => void
  onEliminar: (producto: Producto) => void
}

const BOTON_STOCK =
  'grid size-7 place-items-center rounded-md text-texto-3 transition-colors hover:bg-elevated hover:text-texto disabled:pointer-events-none disabled:opacity-30'

export function ProductosTabla({
  productos,
  idsActualizando,
  stockCeroEsAlerta,
  onCambiarStock,
  onEditar,
  onEliminar,
}: ProductosTablaProps) {
  return (
    <div className={`${CLASE_TARJETA} overflow-x-auto`}>
      <table className="w-full min-w-[40rem] text-sm tabular-nums">
        <thead>
          <tr className="border-b border-borde text-left text-xs font-medium text-texto-3">
            <th scope="col" className="py-2.5 pr-3 pl-4 font-medium">Producto</th>
            <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">Proveedor</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Costo</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Stock</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Estado</th>
            <th scope="col" className="py-2.5 pr-4 pl-3 text-right font-medium">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {productos.map((producto) => {
            const actualizando = idsActualizando.has(producto.id)
            return (
              <tr key={producto.id} className="h-12 transition-colors hover:bg-elevated/50">
                <td className="max-w-0 py-1.5 pr-3 pl-4">
                  <p className="truncate font-medium text-texto" title={producto.nombre}>
                    {producto.nombre}
                  </p>
                  {/* En pantallas chicas el proveedor va debajo del nombre (su columna se esconde). */}
                  <p className="truncate text-xs text-texto-3">
                    {producto.unidadDefecto ?? 'sin unidad'}
                    <span className="md:hidden"> · {producto.nombreProveedor}</span>
                  </p>
                </td>
                <td className="hidden max-w-48 px-3 py-1.5 text-texto-2 md:table-cell">
                  <p className="truncate" title={producto.nombreProveedor}>{producto.nombreProveedor}</p>
                </td>
                <td className="px-3 py-1.5 text-right whitespace-nowrap text-texto">
                  {producto.precioCosto > 0 ? formatearMoneda(producto.precioCosto) : <span className="text-texto-3">—</span>}
                </td>
                <td className="px-3 py-1.5 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className={BOTON_STOCK}
                      aria-label={`Restar 1 a ${producto.nombre}`}
                      disabled={actualizando || producto.stockActual < 1}
                      onClick={() => onCambiarStock(producto, -1)}
                    >
                      <Minus className="size-3.5" aria-hidden />
                    </button>
                    <span
                      aria-live="polite"
                      aria-label={`Stock actual: ${formatearCantidad(producto.stockActual)}`}
                      className={`min-w-8 text-center font-semibold text-texto transition-opacity ${actualizando ? 'opacity-40' : ''}`}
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
                      <Plus className="size-3.5" aria-hidden />
                    </button>
                    <span className="ml-1 text-xs text-texto-3">mín. {formatearCantidad(producto.stockMinimo)}</span>
                  </div>
                </td>
                <td className="px-3 py-1.5">
                  <BadgeStock producto={producto} mostrarOk stockCeroEsAlerta={stockCeroEsAlerta} />
                </td>
                <td className="py-1.5 pr-4 pl-3">
                  <div className="flex items-center justify-end gap-0.5">
                    <a
                      href={crearLinkWhatsApp(producto.telefonoProveedor, crearMensajePedido([producto.nombre]))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={clasesBoton('fantasma', true)}
                      aria-label={`Pedido rápido de ${producto.nombre} por WhatsApp`}
                      title="Pedido rápido por WhatsApp"
                    >
                      <MessageCircle className="size-4" aria-hidden />
                    </a>
                    <Boton
                      variante="fantasma"
                      icono={Pencil}
                      aria-label={`Editar ${producto.nombre}`}
                      title="Editar"
                      onClick={() => onEditar(producto)}
                    />
                    <Boton
                      variante="fantasma"
                      icono={Trash2}
                      aria-label={`Eliminar ${producto.nombre}`}
                      title="Eliminar"
                      onClick={() => onEliminar(producto)}
                    />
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
