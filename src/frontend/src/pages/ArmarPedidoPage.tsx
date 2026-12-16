// Pantalla "Armar pedido" (/pedidos/armar?proveedorId=5):
// elegís proveedor → se listan TODOS sus productos con cantidad 0 → buscás y cargás cantidades →
// repasás con "Solo agregados" → copiás el mensaje para WhatsApp y/o lo guardás como Pendiente.
// El proveedor elegido vive en la URL (?proveedorId=) para poder entrar directo desde las alertas de Inicio.
import { ArrowLeft, ClipboardCopy, ListChecks, Save, Search, Truck, X } from 'lucide-react'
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
import { esBajoStock } from '../utils/stock'
import { compararTexto, normalizarTexto } from '../utils/texto'
import { copiarAlPortapapeles, crearMensajePedidoConCantidades } from '../utils/whatsapp'

/**
 * Cantidad cargada en el input → número. Vacío cuenta como 0 (el usuario borró el campo).
 * null = inválida (decimales, negativa o arriba del máximo del backend).
 */
function leerCantidad(valor: string | undefined): number | null {
  if (!valor?.trim()) return 0
  const n = Number(valor)
  return Number.isInteger(n) && n >= 0 && n <= PEDIDO_ITEM_CANTIDAD_MAX ? n : null
}

export function ArmarPedidoPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [parametros, setParametros] = useSearchParams()
  const proveedorId = Number(parametros.get('proveedorId')) || null

  const proveedores = useApi(proveedoresService.getAll)
  const productos = useApi(productosService.getAll)

  // Las cantidades viven en un diccionario { productoId: "texto del input" }, SEPARADAS de la lista que se ve.
  // Así el buscador y el filtro "Solo agregados" solo cambian qué filas se muestran: nunca tocan lo cargado.
  // Se guardan junto con el proveedor al que pertenecen, para empezar de cero si se cambia de proveedor.
  const [armado, setArmado] = useState<{ proveedorId: number | null; cantidades: Record<number, string> }>({
    proveedorId: null,
    cantidades: {},
  })
  const [busqueda, setBusqueda] = useState('')
  const [soloAgregados, setSoloAgregados] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Si cambió el proveedor (por el <select> o por la URL), todo vuelve a 0 y se limpian los filtros.
  // Es "ajustar estado durante el render" (patrón recomendado por React en vez de un useEffect).
  if (armado.proveedorId !== proveedorId) {
    setArmado({ proveedorId, cantidades: {} })
    setBusqueda('')
    setSoloAgregados(false)
    setError(null)
  }
  const { cantidades } = armado

  const proveedor = proveedores.data?.find((p) => p.id === proveedorId) ?? null

  // Todos los productos del proveedor: primero los de bajo stock (como guía), después alfabético.
  const productosDelProveedor = useMemo(
    () =>
      (productos.data ?? [])
        .filter((p) => p.proveedorId === proveedorId)
        .sort((a, b) => Number(esBajoStock(b)) - Number(esBajoStock(a)) || compararTexto(a.nombre, b.nombre)),
    [productos.data, proveedorId],
  )

  // Lo que realmente se pide: solo cantidad > 0. Es la ÚNICA fuente para el total, WhatsApp y el guardado.
  const agregados = productosDelProveedor
    .map((producto) => ({ producto, cantidad: leerCantidad(cantidades[producto.id]) }))
    .filter((i): i is { producto: Producto; cantidad: number } => i.cantidad !== null && i.cantidad > 0)
  const invalidos = productosDelProveedor.filter((p) => leerCantidad(cantidades[p.id]) === null)

  // normalizarTexto (utils/texto.ts) saca tildes con normalize('NFD') y pasa a minúsculas: "jamon" encuentra "Jamón".
  const termino = normalizarTexto(busqueda)
  const visibles = productosDelProveedor.filter(
    (p) =>
      (!termino || normalizarTexto(p.nombre).includes(termino)) &&
      (!soloAgregados || (leerCantidad(cantidades[p.id]) ?? 0) > 0),
  )

  const total = agregados.reduce((suma, i) => suma + i.cantidad * i.producto.precioCosto, 0)
  const sinCosto = agregados.filter((i) => i.producto.precioCosto === 0).length
  const sinAgregados = agregados.length === 0

  function cambiarProveedor(id: string) {
    setParametros(id ? { proveedorId: id } : {}, { replace: true })
  }

  function cambiarCantidad(productoId: number, valor: string) {
    setArmado((previo) => ({ ...previo, cantidades: { ...previo.cantidades, [productoId]: valor } }))
  }

  /** Devuelve los ítems a enviar, o null si hay algo para corregir (y deja el error a la vista). */
  function validar() {
    if (invalidos.length > 0) {
      setError(`Revisá la cantidad de "${invalidos[0].nombre}": tiene que ser un número entero, 0 o más.`)
      return null
    }
    if (sinAgregados) {
      setError('Cargá una cantidad en al menos un producto.')
      return null
    }
    setError(null)
    return agregados
  }

  async function copiar() {
    const items = validar()
    if (!items || !proveedor) return
    const texto = crearMensajePedidoConCantidades(
      proveedor.razonSocial,
      items.map((i) => ({ cantidad: i.cantidad, nombre: i.producto.nombre })),
    )
    if (await copiarAlPortapapeles(texto)) toast.exito('Mensaje copiado. Pegalo en el chat del proveedor.')
    else toast.error('No se pudo copiar. Probá desde el navegador del celu o la compu con la app en https.')
  }

  async function guardar() {
    const items = validar()
    if (!items || !proveedorId || guardando) return
    setGuardando(true)
    try {
      await pedidosService.armar({
        proveedorId,
        items: items.map((i) => ({ productoId: i.producto.id, cantidad: i.cantidad })),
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

  let listado
  if (productosDelProveedor.length === 0) {
    listado = (
      <EstadoVacio
        icono={Truck}
        titulo="Este proveedor no tiene productos"
        descripcion="Asignale productos desde la pantalla de Productos."
      />
    )
  } else if (visibles.length === 0) {
    listado = (
      <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-8 text-center text-sm text-zinc-500">
        {soloAgregados && !termino
          ? 'Todavía no cargaste cantidades.'
          : `Ningún producto${soloAgregados ? ' agregado' : ''} coincide con "${busqueda.trim()}".`}
      </p>
    )
  } else {
    listado = (
      <ul className={`${CLASE_TARJETA} divide-y divide-zinc-800/70 overflow-hidden`}>
        {visibles.map((producto) => {
          const cantidad = leerCantidad(cantidades[producto.id])
          const agregado = (cantidad ?? 0) > 0
          const idInput = `cantidad-${producto.id}`
          return (
            <li
              key={producto.id}
              className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pr-4 pl-4 transition-colors ${agregado ? 'bg-marca-500/5' : ''}`}
            >
              <div className="min-w-0 flex-1 basis-48">
                <p className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                  <span className="truncate">{producto.nombre}</span>
                  <BadgeStock producto={producto} />
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                  Stock {producto.stockActual} · mínimo {producto.stockMinimo} ·{' '}
                  {producto.precioCosto > 0 ? `${formatearMoneda(producto.precioCosto)} c/u` : 'sin costo cargado'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor={idInput} className="sr-only">
                  Cantidad de {producto.nombre}
                </label>
                <input
                  id={idInput}
                  className={`${CLASE_INPUT} w-20 text-right tabular-nums`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={PEDIDO_ITEM_CANTIDAD_MAX}
                  step={1}
                  value={cantidades[producto.id] ?? '0'}
                  aria-invalid={cantidad === null || undefined}
                  // Al tocar el campo se selecciona el "0": escribir "12" no termina en "012".
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => cambiarCantidad(producto.id, e.target.value)}
                />
                <p className={`w-28 text-right text-sm font-semibold tabular-nums ${agregado ? 'text-zinc-50' : 'text-zinc-600'}`}>
                  {formatearMoneda((cantidad ?? 0) * producto.precioCosto)}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    )
  }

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
            {productosDelProveedor.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
                  <input
                    type="search"
                    aria-label="Buscar producto"
                    className={`${CLASE_INPUT} pr-9 pl-9`}
                    placeholder="Buscar producto..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    autoComplete="off"
                  />
                  {busqueda && (
                    <button
                      type="button"
                      onClick={() => setBusqueda('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-500 transition-colors hover:text-zinc-200"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-pressed={soloAgregados}
                  onClick={() => setSoloAgregados((v) => !v)}
                  className={`${clasesBoton(soloAgregados ? 'primario' : 'secundario')} tabular-nums`}
                >
                  <ListChecks className="size-4" aria-hidden />
                  Solo agregados ({agregados.length})
                </button>
              </div>
            )}

            {listado}

            <div className={`${CLASE_TARJETA} flex flex-col gap-4 p-4`}>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-500">
                    Costo total estimado · {agregados.length} {agregados.length === 1 ? 'producto' : 'productos'}
                  </p>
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
                <button
                  type="button"
                  className={clasesBoton('whatsapp')}
                  onClick={copiar}
                  disabled={sinAgregados || guardando}
                >
                  <ClipboardCopy className="size-4" aria-hidden />
                  Copiar para WhatsApp
                </button>
                <Boton icono={Save} onClick={guardar} cargando={guardando} disabled={sinAgregados}>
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
      <EncabezadoPagina titulo="Armar pedido" subtitulo="Cargá cantidades en los productos que necesitás pedir." />
      {contenido}
    </>
  )
}
