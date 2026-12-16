// Pantalla "Armar pedido" (/pedidos/armar?proveedorId=5):
// elegís proveedor → se precargan sus productos con bajo stock y una cantidad sugerida →
// ajustás, agregás o sacás → copiás el mensaje para WhatsApp y/o lo guardás como Pendiente.
// El proveedor elegido vive en la URL (?proveedorId=) para poder entrar directo desde las alertas de Inicio.
import { ArrowLeft, ClipboardCopy, Plus, Save, Trash2, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { BadgeStock } from '../components/productos/BadgeStock'
import { Boton } from '../components/ui/Boton'
import { Campo } from '../components/ui/Campo'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { AvisoError, EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { CLASE_INPUT, CLASE_TARJETA, clasesBoton } from '../components/ui/estilos'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { obtenerMensajeError, pedidosService, productosService, proveedoresService } from '../services'
import { PEDIDO_ITEM_CANTIDAD_MAX, type Producto } from '../types'
import { formatearMoneda } from '../utils/formato'
import { cantidadSugerida, esBajoStock } from '../utils/stock'
import { compararTexto } from '../utils/texto'
import { copiarAlPortapapeles, crearMensajePedidoConCantidades } from '../utils/whatsapp'

/** Una línea del pedido en armado. La cantidad es string porque es lo que maneja el <input>. */
interface ItemArmado {
  producto: Producto
  cantidad: string
}

/** Entero entre 1 y el máximo del backend; si no, null. */
function cantidadValida(valor: string): number | null {
  const n = Number(valor)
  return Number.isInteger(n) && n >= 1 && n <= PEDIDO_ITEM_CANTIDAD_MAX ? n : null
}

/** Precarga: los productos del proveedor con bajo stock, primero los que están en 0. */
function precargar(productosDelProveedor: Producto[]): ItemArmado[] {
  return productosDelProveedor
    .filter(esBajoStock)
    .sort((a, b) => a.stockActual - b.stockActual || compararTexto(a.nombre, b.nombre))
    .map((producto) => ({ producto, cantidad: String(cantidadSugerida(producto)) }))
}

export function ArmarPedidoPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [parametros, setParametros] = useSearchParams()
  const proveedorId = Number(parametros.get('proveedorId')) || null

  const proveedores = useApi(proveedoresService.getAll)
  const productos = useApi(productosService.getAll)

  // Los ítems se guardan junto con el proveedor para el que se armaron.
  const [armado, setArmado] = useState<{ proveedorId: number | null; items: ItemArmado[] }>({
    proveedorId: null,
    items: [],
  })
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const proveedor = proveedores.data?.find((p) => p.id === proveedorId) ?? null
  const productosDelProveedor = useMemo(
    () => (productos.data ?? []).filter((p) => p.proveedorId === proveedorId),
    [productos.data, proveedorId],
  )

  // Si cambió el proveedor (por el <select> o por la URL), se vuelve a precargar.
  // Es "ajustar estado durante el render" (patrón recomendado por React en vez de un useEffect):
  // React descarta este render y vuelve a dibujar enseguida con los ítems nuevos.
  if (productos.data && armado.proveedorId !== proveedorId) {
    setArmado({ proveedorId, items: precargar(productosDelProveedor) })
    setError(null)
  }
  const items = armado.items

  const disponibles = productosDelProveedor
    .filter((p) => !items.some((i) => i.producto.id === p.id))
    .sort((a, b) => compararTexto(a.nombre, b.nombre))

  const total = items.reduce((suma, i) => suma + (cantidadValida(i.cantidad) ?? 0) * i.producto.precioCosto, 0)
  const sinCosto = items.filter((i) => i.producto.precioCosto === 0).length

  function cambiarProveedor(id: string) {
    setParametros(id ? { proveedorId: id } : {}, { replace: true })
  }

  function cambiarCantidad(productoId: number, cantidad: string) {
    setArmado((previo) => ({
      ...previo,
      items: previo.items.map((i) => (i.producto.id === productoId ? { ...i, cantidad } : i)),
    }))
  }

  function quitar(productoId: number) {
    setArmado((previo) => ({ ...previo, items: previo.items.filter((i) => i.producto.id !== productoId) }))
  }

  function agregar(productoId: string) {
    const producto = productosDelProveedor.find((p) => p.id === Number(productoId))
    if (!producto) return
    const cantidad = esBajoStock(producto) ? cantidadSugerida(producto) : 1
    setArmado((previo) => ({ ...previo, items: [...previo.items, { producto, cantidad: String(cantidad) }] }))
  }

  /** Valida todo el pedido; devuelve los ítems con su cantidad numérica o null (y deja el error a la vista). */
  function validar() {
    if (items.length === 0) {
      setError('Agregá al menos un producto.')
      return null
    }
    const invalido = items.find((i) => cantidadValida(i.cantidad) === null)
    if (invalido) {
      setError(`Revisá la cantidad de "${invalido.producto.nombre}": tiene que ser un número entero mayor a 0.`)
      return null
    }
    setError(null)
    return items.map((i) => ({ producto: i.producto, cantidad: cantidadValida(i.cantidad)! }))
  }

  async function copiar() {
    const validos = validar()
    if (!validos || !proveedor) return
    const texto = crearMensajePedidoConCantidades(
      proveedor.razonSocial,
      validos.map((i) => ({ cantidad: i.cantidad, nombre: i.producto.nombre })),
    )
    if (await copiarAlPortapapeles(texto)) toast.exito('Mensaje copiado. Pegalo en el chat del proveedor.')
    else toast.error('No se pudo copiar. Probá desde el navegador del celu o la compu con la app en https.')
  }

  async function guardar() {
    const validos = validar()
    if (!validos || !proveedorId || guardando) return
    setGuardando(true)
    try {
      await pedidosService.armar({
        proveedorId,
        items: validos.map((i) => ({ productoId: i.producto.id, cantidad: i.cantidad })),
      })
      toast.exito('Pedido guardado como pendiente. Cuando llegue la mercadería, recibilo desde Pedidos.')
      navigate('/pedidos')
    } catch (e) {
      setError(obtenerMensajeError(e))
    } finally {
      setGuardando(false)
    }
  }

  const volver = (
    <Link to="/pedidos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100">
      <ArrowLeft className="size-4" aria-hidden />
      Pedidos
    </Link>
  )

  let contenido
  const errorCarga = proveedores.error ?? productos.error
  if (errorCarga && (!proveedores.data || !productos.data)) {
    contenido = (
      <EstadoError
        mensaje={errorCarga}
        onReintentar={() => {
          proveedores.recargar()
          productos.recargar()
        }}
      />
    )
  } else if (!proveedores.data || !productos.data) {
    contenido = <EstadoCargando texto="Cargando proveedores y productos..." />
  } else if (proveedores.data.length === 0) {
    contenido = (
      <EstadoVacio
        icono={Truck}
        titulo="Primero cargá un proveedor"
        accion={
          <Link to="/proveedores" className="text-sm font-medium text-marca-400 transition-colors hover:text-marca-300">
            Ir a Proveedores
          </Link>
        }
      />
    )
  } else {
    contenido = (
      <div className="flex flex-col gap-6">
        <Campo etiqueta="Proveedor" htmlFor="armar-proveedor">
          <select
            id="armar-proveedor"
            className={`${CLASE_INPUT} sm:max-w-sm`}
            value={proveedorId ?? ''}
            onChange={(e) => cambiarProveedor(e.target.value)}
          >
            <option value="">Elegí un proveedor...</option>
            {[...proveedores.data]
              .sort((a, b) => compararTexto(a.razonSocial, b.razonSocial))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.razonSocial}
                </option>
              ))}
          </select>
        </Campo>

        {proveedor && (
          <>
            {items.length === 0 ? (
              <EstadoVacio
                icono={Truck}
                titulo={productosDelProveedor.length === 0 ? 'Este proveedor no tiene productos' : 'Nada con bajo stock'}
                descripcion={
                  productosDelProveedor.length === 0
                    ? 'Asignale productos desde la pantalla de Productos.'
                    : 'Ningún producto de este proveedor está por debajo del mínimo. Podés agregar productos a mano abajo.'
                }
              />
            ) : (
              <ul className={`${CLASE_TARJETA} divide-y divide-zinc-800/70 overflow-hidden`}>
                {items.map((item) => {
                  const cantidad = cantidadValida(item.cantidad)
                  const idInput = `cantidad-${item.producto.id}`
                  return (
                    <li key={item.producto.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pr-2 pl-4">
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                          <span className="truncate">{item.producto.nombre}</span>
                          <BadgeStock producto={item.producto} />
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                          Stock {item.producto.stockActual} · mínimo {item.producto.stockMinimo} ·{' '}
                          {item.producto.precioCosto > 0 ? `${formatearMoneda(item.producto.precioCosto)} c/u` : 'sin costo cargado'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <label htmlFor={idInput} className="sr-only">
                          Cantidad de {item.producto.nombre}
                        </label>
                        <input
                          id={idInput}
                          className={`${CLASE_INPUT} w-20 text-right tabular-nums`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={PEDIDO_ITEM_CANTIDAD_MAX}
                          step={1}
                          value={item.cantidad}
                          aria-invalid={cantidad === null || undefined}
                          onChange={(e) => cambiarCantidad(item.producto.id, e.target.value)}
                        />
                        <p className="w-28 text-right text-sm font-semibold text-zinc-50 tabular-nums">
                          {formatearMoneda((cantidad ?? 0) * item.producto.precioCosto)}
                        </p>
                        <Boton
                          variante="fantasma"
                          icono={Trash2}
                          aria-label={`Sacar ${item.producto.nombre} del pedido`}
                          onClick={() => quitar(item.producto.id)}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}

            {disponibles.length > 0 && (
              <Campo etiqueta="Agregar otro producto de este proveedor" htmlFor="armar-agregar">
                <div className="relative sm:max-w-sm">
                  <Plus className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
                  {/* value="" fijo: al elegir uno se agrega a la lista y el select vuelve a quedar vacío. */}
                  <select
                    id="armar-agregar"
                    className={`${CLASE_INPUT} pl-9`}
                    value=""
                    onChange={(e) => agregar(e.target.value)}
                  >
                    <option value="">Elegí un producto...</option>
                    {disponibles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} (stock {p.stockActual})
                      </option>
                    ))}
                  </select>
                </div>
              </Campo>
            )}

            <div className={`${CLASE_TARJETA} flex flex-col gap-4 p-4`}>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-500">Costo total estimado</p>
                  <p className="text-xs text-zinc-600">Solo para control interno: no va en el mensaje.</p>
                </div>
                <p className="text-2xl font-semibold tracking-tight text-zinc-50 tabular-nums">{formatearMoneda(total)}</p>
              </div>
              {sinCosto > 0 && (
                <p className="text-xs text-amber-400/90">
                  {sinCosto === 1 ? '1 producto no tiene' : `${sinCosto} productos no tienen`} costo cargado: el total real va a ser mayor.
                </p>
              )}
              {error && <AvisoError mensaje={error} />}
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" className={clasesBoton('whatsapp')} onClick={copiar} disabled={guardando}>
                  <ClipboardCopy className="size-4" aria-hidden />
                  Copiar para WhatsApp
                </button>
                <Boton icono={Save} onClick={guardar} cargando={guardando}>
                  Guardar pedido
                </Boton>
              </div>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <>
      {volver}
      <EncabezadoPagina titulo="Armar pedido" subtitulo="Se precargan los productos con bajo stock del proveedor." />
      {contenido}
    </>
  )
}
