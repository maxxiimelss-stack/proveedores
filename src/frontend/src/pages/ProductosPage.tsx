// Pantalla de Productos: buscador, filtros, +/- de stock, pedido por WhatsApp y ABM.
// Los filtros viven en la URL (?q=cafe&proveedor=3&bajoStock=1): si recargás o compartís el link, se mantienen.
import { Package, Plus, Search, SearchX, Truck } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ProductoCard } from '../components/productos/ProductoCard'
import { ProductoForm } from '../components/productos/ProductoForm'
import { Boton } from '../components/ui/Boton'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { CLASE_CHECKBOX, CLASE_INPUT } from '../components/ui/estilos'
import { EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { obtenerMensajeError, productosService, proveedoresService } from '../services'
import type { Producto, ProductoCreacion } from '../types'
import { esBajoStock } from '../utils/stock'
import { compararTexto, normalizarTexto } from '../utils/texto'

/** null = cerrado; { producto: undefined } = alta; { producto } = edición. */
type EstadoFormulario = { producto?: Producto } | null

interface Filtros {
  busqueda: string
  proveedorFiltro: string
  soloBajoStock: boolean
}

const SIN_FILTROS: Filtros = { busqueda: '', proveedorFiltro: '', soloBajoStock: false }

/** URL → filtros: ?q=cafe&proveedor=3&bajoStock=1 */
function leerFiltros(parametros: URLSearchParams): Filtros {
  return {
    busqueda: parametros.get('q') ?? '',
    proveedorFiltro: parametros.get('proveedor') ?? '',
    soloBajoStock: parametros.get('bajoStock') === '1',
  }
}

/** Filtros → URL (solo los que tienen valor). */
function escribirFiltros({ busqueda, proveedorFiltro, soloBajoStock }: Filtros): URLSearchParams {
  const parametros = new URLSearchParams()
  if (busqueda) parametros.set('q', busqueda)
  if (proveedorFiltro) parametros.set('proveedor', proveedorFiltro)
  if (soloBajoStock) parametros.set('bajoStock', '1')
  return parametros
}

export function ProductosPage() {
  const toast = useToast()
  const productos = useApi(productosService.getAll)
  const proveedores = useApi(proveedoresService.getAll)

  const [formulario, setFormulario] = useState<EstadoFormulario>(null)
  const [aEliminar, setAEliminar] = useState<Producto | null>(null)

  // ---------- Filtros ----------
  // La fuente de verdad es el estado de React (encola bien los cambios aunque se tipee rápido);
  // la URL solo lo refleja. Si escribiéramos directo en la URL con setSearchParams(prev => ...),
  // dos cambios seguidos antes de un render leen un `prev` viejo y uno se pierde.
  const [parametros, setParametros] = useSearchParams()
  const [filtros, setFiltros] = useState<Filtros>(() => leerFiltros(parametros))
  const { busqueda, proveedorFiltro, soloBajoStock } = filtros
  const hayFiltros = Boolean(busqueda || proveedorFiltro || soloBajoStock)

  const cambiarFiltro = <K extends keyof Filtros>(clave: K, valor: Filtros[K]) =>
    setFiltros((previos) => ({ ...previos, [clave]: valor }))

  // Estado → URL. Solo navega si cambió algo (si no, cada navegación dispararía otra: loop infinito).
  useEffect(() => {
    const nuevos = escribirFiltros(filtros)
    if (nuevos.toString() !== parametros.toString()) {
      setParametros(nuevos, { replace: true }) // replace: no llenar el historial con cada tecla
    }
  }, [filtros, parametros, setParametros])

  // useMemo: recalcula la lista filtrada solo cuando cambian los datos o los filtros.
  const filtrados = useMemo(() => {
    const texto = normalizarTexto(busqueda)
    return (productos.data ?? [])
      .filter((p) => !texto || normalizarTexto(p.nombre).includes(texto))
      .filter((p) => !proveedorFiltro || String(p.proveedorId) === proveedorFiltro)
      .filter((p) => !soloBajoStock || esBajoStock(p))
      .sort((a, b) => compararTexto(a.nombre, b.nombre))
  }, [productos.data, busqueda, proveedorFiltro, soloBajoStock])

  // ---------- Stock + / - ----------
  // El ref bloquea al instante (sin esperar un render) un segundo click sobre el mismo producto;
  // el estado sirve para deshabilitar los botones en pantalla.
  const stockEnCurso = useRef(new Set<number>())
  const [idsActualizando, setIdsActualizando] = useState<ReadonlySet<number>>(new Set())

  async function cambiarStock(producto: Producto, delta: 1 | -1) {
    if (stockEnCurso.current.has(producto.id)) return
    if (delta === -1 && producto.stockActual < 1) return // nunca por debajo de 0 (con 0,5 kg tampoco se puede restar 1)

    stockEnCurso.current.add(producto.id)
    setIdsActualizando(new Set(stockEnCurso.current))
    try {
      await productosService.actualizarStock(producto.id, delta)
      productos.setData((lista) =>
        lista?.map((p) => (p.id === producto.id ? { ...p, stockActual: Math.round((p.stockActual + delta) * 100) / 100 } : p)) ?? null,
      )
    } catch (error) {
      toast.error(obtenerMensajeError(error))
      productos.recargar() // por si el stock cambió desde otro dispositivo
    } finally {
      stockEnCurso.current.delete(producto.id)
      setIdsActualizando(new Set(stockEnCurso.current))
    }
  }

  // ---------- ABM ----------
  async function guardar(datos: ProductoCreacion) {
    const editando = formulario?.producto
    if (editando) {
      await productosService.update(editando.id, datos)
      toast.exito(`"${datos.nombre}" se actualizó.`)
    } else {
      await productosService.create(datos)
      toast.exito(`"${datos.nombre}" se creó.`)
    }
    setFormulario(null)
    productos.recargar()
  }

  async function eliminar() {
    if (!aEliminar) return
    await productosService.remove(aEliminar.id)
    toast.exito(`"${aEliminar.nombre}" se eliminó.`)
    setAEliminar(null)
    productos.recargar()
  }

  // ---------- Render ----------
  let contenido
  if (productos.error && !productos.data) {
    contenido = <EstadoError mensaje={productos.error} onReintentar={productos.recargar} />
  } else if (!productos.data) {
    contenido = <EstadoCargando texto="Cargando productos..." />
  } else if (productos.data.length === 0) {
    contenido = (
      <EstadoVacio
        icono={Package}
        titulo="Todavía no hay productos"
        descripcion="Cargá tu primer producto para empezar a controlar el stock."
        accion={<Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo producto</Boton>}
      />
    )
  } else if (filtrados.length === 0) {
    contenido = (
      <EstadoVacio
        icono={SearchX}
        titulo="Ningún producto coincide con los filtros"
        accion={
          <Boton variante="secundario" onClick={() => setFiltros(SIN_FILTROS)}>
            Limpiar filtros
          </Boton>
        }
      />
    )
  } else {
    contenido = (
      <ul className="grid gap-3 lg:grid-cols-2">
        {filtrados.map((producto) => (
          <ProductoCard
            key={producto.id}
            producto={producto}
            actualizandoStock={idsActualizando.has(producto.id)}
            onCambiarStock={(delta) => cambiarStock(producto, delta)}
            onEditar={() => setFormulario({ producto })}
            onEliminar={() => setAEliminar(producto)}
          />
        ))}
      </ul>
    )
  }

  const total = productos.data?.length ?? 0

  return (
    <>
      <EncabezadoPagina
        titulo="Productos"
        subtitulo={productos.data ? `${total} ${total === 1 ? 'producto' : 'productos'}` : undefined}
        acciones={<Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo producto</Boton>}
      />

      {total > 0 && (
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
            <input
              type="search"
              aria-label="Buscar producto por nombre"
              placeholder="Buscar por nombre..."
              className={`${CLASE_INPUT} pl-9`}
              value={busqueda}
              onChange={(e) => cambiarFiltro('busqueda', e.target.value)}
            />
          </div>
          <select
            aria-label="Filtrar por proveedor"
            className={`${CLASE_INPUT} sm:w-56`}
            value={proveedorFiltro}
            onChange={(e) => cambiarFiltro('proveedorFiltro', e.target.value)}
          >
            <option value="">Todos los proveedores</option>
            {proveedores.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.razonSocial}
              </option>
            ))}
          </select>
          <label className="flex h-10 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-300 transition-colors select-none hover:border-zinc-700">
            <input
              type="checkbox"
              className={CLASE_CHECKBOX}
              checked={soloBajoStock}
              onChange={(e) => cambiarFiltro('soloBajoStock', e.target.checked)}
            />
            Solo bajo stock
          </label>
        </div>
      )}

      {hayFiltros && productos.data && filtrados.length > 0 && (
        <p className="mb-3 text-[13px] text-zinc-500 tabular-nums">
          Mostrando {filtrados.length} de {total}
        </p>
      )}

      {contenido}

      <Modal
        abierto={formulario !== null}
        titulo={formulario?.producto ? 'Editar producto' : 'Nuevo producto'}
        onCerrar={() => setFormulario(null)}
      >
        {proveedores.error && !proveedores.data ? (
          <EstadoError mensaje={proveedores.error} onReintentar={proveedores.recargar} />
        ) : !proveedores.data ? (
          <EstadoCargando texto="Cargando proveedores..." />
        ) : proveedores.data.length === 0 ? (
          <EstadoVacio
            icono={Truck}
            titulo="Primero cargá un proveedor"
            descripcion="Cada producto pertenece a un proveedor."
            accion={
              <Link to="/proveedores" className="text-sm font-medium text-marca-400 transition-colors hover:text-marca-300">
                Ir a Proveedores
              </Link>
            }
          />
        ) : (
          <ProductoForm
            inicial={formulario?.producto}
            proveedores={[...proveedores.data].sort((a, b) => compararTexto(a.razonSocial, b.razonSocial))}
            onGuardar={guardar}
            onCancelar={() => setFormulario(null)}
          />
        )}
      </Modal>

      <ConfirmarDialog
        abierto={aEliminar !== null}
        titulo="Eliminar producto"
        mensaje={
          <>
            ¿Eliminar <strong className="font-medium text-zinc-100">{aEliminar?.nombre}</strong>? Se borra definitivamente y no se
            puede deshacer.
          </>
        }
        textoConfirmar="Eliminar"
        onConfirmar={eliminar}
        onCerrar={() => setAEliminar(null)}
      />
    </>
  )
}
