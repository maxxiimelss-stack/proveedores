// Pantalla "Armar pedido" (/pedidos/armar?proveedorId=5):
// buscás y elegís el proveedor → se listan TODOS sus productos en 0 → buscás y cargás cantidad, unidad y nota →
// repasás con "Solo agregados" → copiás el mensaje para WhatsApp y/o lo guardás como Pendiente.
// El proveedor elegido vive en la URL (?proveedorId=) para poder entrar directo desde las alertas de Inicio.
import { ArrowLeft, ClipboardCopy, ListChecks, Save, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { FilaArmado, type LineaArmado } from '../components/pedidos/FilaArmado'
import { SelectorProveedor } from '../components/pedidos/SelectorProveedor'
import { Boton } from '../components/ui/Boton'
import { Buscador } from '../components/ui/Buscador'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { AvisoError, EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { CLASE_TARJETA, clasesBoton } from '../components/ui/estilos'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { obtenerMensajeError, pedidosService, productosService, proveedoresService } from '../services'
import type { Producto } from '../types'
import { parsearCantidad } from '../utils/cantidades'
import { formatearMoneda } from '../utils/formato'
import { esBajoStock } from '../utils/stock'
import { coincide, compararTexto } from '../utils/texto'
import { limpiarUnidad, sonEquivalentes } from '../utils/unidades'
import { copiarAlPortapapeles, crearMensajePedidoConCantidades } from '../utils/whatsapp'

/** Renglón sin tocar: cantidad 0, con la unidad propia del producto precargada. */
const lineaInicial = (producto: Producto): LineaArmado => ({
  cantidad: '0',
  unidad: producto.unidadDefecto ?? '',
  nota: '',
  notaAbierta: false,
})

/** Todo lo que se calcula de un renglón: se usa igual para la lista, el total, WhatsApp y el guardado. */
interface Renglon {
  producto: Producto
  linea: LineaArmado
  /** null = texto inválido. */
  cantidad: number | null
  /** null = no se puede estimar: pedido en otra unidad que la del costo del producto. */
  subtotal: number | null
}

export function ArmarPedidoPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [parametros, setParametros] = useSearchParams()
  const proveedorId = Number(parametros.get('proveedorId')) || null

  const proveedores = useApi(proveedoresService.getAll)
  const productos = useApi(productosService.getAll)

  // Lo cargado vive en un diccionario { productoId: renglón }, SEPARADO de la lista que se ve:
  // el buscador y "Solo agregados" solo cambian qué filas se muestran, nunca tocan lo cargado.
  // Se guarda junto al proveedor al que pertenece para arrancar de cero si se cambia de proveedor.
  const [armado, setArmado] = useState<{ proveedorId: number | null; lineas: Record<number, LineaArmado> }>({
    proveedorId: null,
    lineas: {},
  })
  const [busqueda, setBusqueda] = useState('')
  const [soloAgregados, setSoloAgregados] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Si cambió el proveedor (por el selector o por la URL), todo vuelve a 0 y se limpian los filtros.
  // Es "ajustar estado durante el render" (patrón recomendado por React en vez de un useEffect).
  if (armado.proveedorId !== proveedorId) {
    setArmado({ proveedorId, lineas: {} })
    setBusqueda('')
    setSoloAgregados(false)
    setError(null)
  }

  const proveedor = proveedores.data?.find((p) => p.id === proveedorId) ?? null

  // Todos los productos del proveedor: primero los de bajo stock (como guía), después alfabético.
  const productosDelProveedor = useMemo(
    () =>
      (productos.data ?? [])
        .filter((p) => p.proveedorId === proveedorId)
        .sort((a, b) => Number(esBajoStock(b)) - Number(esBajoStock(a)) || compararTexto(a.nombre, b.nombre)),
    [productos.data, proveedorId],
  )

  const renglones: Renglon[] = productosDelProveedor.map((producto) => {
    const linea = armado.lineas[producto.id] ?? lineaInicial(producto)
    const cantidad = parsearCantidad(linea.cantidad)
    // El costo del producto está expresado en SU unidad: solo se puede estimar si se pide en la misma.
    const estimable = sonEquivalentes(linea.unidad, producto.unidadDefecto)
    return { producto, linea, cantidad, subtotal: estimable ? (cantidad ?? 0) * producto.precioCosto : null }
  })

  // ÚNICA fuente para el total, el mensaje de WhatsApp y lo que se guarda: solo cantidad > 0.
  const agregados = renglones.filter((r) => (r.cantidad ?? 0) > 0)
  const invalidos = renglones.filter((r) => r.cantidad === null)
  const aConfirmar = agregados.filter((r) => r.subtotal === null).length
  const sinCosto = agregados.filter((r) => r.subtotal !== null && r.producto.precioCosto === 0).length
  const total = agregados.reduce((suma, r) => suma + (r.subtotal ?? 0), 0)
  const sinAgregados = agregados.length === 0

  const visibles = renglones.filter(
    (r) => coincide(r.producto.nombre, busqueda) && (!soloAgregados || (r.cantidad ?? 0) > 0),
  )

  function elegirProveedor(id: number | null) {
    setParametros(id ? { proveedorId: String(id) } : {}, { replace: true })
  }

  function cambiarLinea(producto: Producto, cambios: Partial<LineaArmado>) {
    setArmado((previo) => ({
      ...previo,
      lineas: { ...previo.lineas, [producto.id]: { ...(previo.lineas[producto.id] ?? lineaInicial(producto)), ...cambios } },
    }))
  }

  /** Devuelve los renglones a enviar, o null si hay algo para corregir (y deja el error a la vista). */
  function validar() {
    if (invalidos.length > 0) {
      setError(`Revisá la cantidad de "${invalidos[0].producto.nombre}". Se puede escribir 2, 0,5, 1.5 o 1/2.`)
      return null
    }
    if (sinAgregados) {
      setError('Cargá una cantidad en al menos un producto.')
      return null
    }
    setError(null)
    return agregados.map((r) => ({
      producto: r.producto,
      cantidad: r.cantidad!,
      unidad: limpiarUnidad(r.linea.unidad),
      nota: r.linea.nota.trim(),
    }))
  }

  async function copiar() {
    const items = validar()
    if (!items || !proveedor) return
    const texto = crearMensajePedidoConCantidades(
      proveedor.razonSocial,
      items.map((i) => ({ cantidad: i.cantidad, nombre: i.producto.nombre, unidad: i.unidad, nota: i.nota })),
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
        items: items.map((i) => ({
          productoId: i.producto.id,
          cantidad: i.cantidad,
          unidad: i.unidad,
          nota: i.nota || undefined,
        })),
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
        {soloAgregados && !busqueda.trim()
          ? 'Todavía no cargaste cantidades.'
          : `Ningún producto${soloAgregados ? ' agregado' : ''} coincide con "${busqueda.trim()}".`}
      </p>
    )
  } else {
    listado = (
      <ul className={`${CLASE_TARJETA} divide-y divide-zinc-800/70 overflow-hidden`}>
        {visibles.map((r) => (
          <FilaArmado
            key={r.producto.id}
            producto={r.producto}
            linea={r.linea}
            cantidad={r.cantidad}
            subtotal={r.subtotal}
            onCambiar={(cambios) => cambiarLinea(r.producto, cambios)}
          />
        ))}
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
        <SelectorProveedor proveedores={proveedores.data} seleccionado={proveedor} onElegir={elegirProveedor} />

        {proveedor && (
          <>
            {productosDelProveedor.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Buscador
                  valor={busqueda}
                  onCambiar={setBusqueda}
                  placeholder="Buscar producto..."
                  etiqueta="Buscar producto"
                  className="flex-1 sm:max-w-sm"
                />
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
                    Costo {aConfirmar > 0 ? 'estimado parcial' : 'total estimado'} · {agregados.length}{' '}
                    {agregados.length === 1 ? 'producto' : 'productos'}
                  </p>
                  <p className="text-xs text-zinc-600">Solo para control interno: no va en el mensaje.</p>
                </div>
                <p className="text-2xl font-semibold tracking-tight text-zinc-50 tabular-nums">
                  {aConfirmar > 0 && <span className="mr-1 text-base text-zinc-500">≥</span>}
                  {formatearMoneda(total)}
                </p>
              </div>
              {aConfirmar > 0 && (
                <p className="text-xs text-amber-400/90">
                  {aConfirmar === 1 ? '1 producto se pide' : `${aConfirmar} productos se piden`} en otra unidad que la de su costo
                  (ej: por caja con costo por kg): {aConfirmar === 1 ? 'queda' : 'quedan'} "a confirmar" y fuera del total.
                </p>
              )}
              {sinCosto > 0 && (
                <p className="text-xs text-amber-400/90">
                  {sinCosto === 1 ? '1 producto no tiene' : `${sinCosto} productos no tienen`} costo cargado: el total real va a ser mayor.
                </p>
              )}
              {error && <AvisoError mensaje={error} />}
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" className={clasesBoton('whatsapp')} onClick={copiar} disabled={sinAgregados || guardando}>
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
