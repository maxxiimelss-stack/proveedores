// Pantalla de Productos: buscador, filtros, +/- de stock, pedido por WhatsApp y ABM.
// Los filtros viven en la URL (?q=cafe&proveedor=3&estado=bajo): si recargás o compartís el link, se mantienen.
import { FileSpreadsheet, LayoutGrid, Package, Plus, Rows3, Search, SearchX, Truck, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ImportarExcelModal } from '../components/importacion/ImportarExcelModal'
import { ProductoCard } from '../components/productos/ProductoCard'
import { ProductoForm } from '../components/productos/ProductoForm'
import { ProductosTabla } from '../components/productos/ProductosTabla'
import { Boton } from '../components/ui/Boton'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { CLASE_INPUT } from '../components/ui/estilos'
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

/** '' = todos; 'bajo' = alertas (mínimo configurado y no se llega); 'cero' = stock 0, tenga mínimo o no. */
type FiltroStock = '' | 'bajo' | 'cero'

interface Filtros {
  busqueda: string
  proveedorFiltro: string
  filtroStock: FiltroStock
}

const SIN_FILTROS: Filtros = { busqueda: '', proveedorFiltro: '', filtroStock: '' }

/** URL → filtros: ?q=cafe&proveedor=3&estado=bajo (también acepta el viejo ?bajoStock=1). */
function leerFiltros(parametros: URLSearchParams): Filtros {
  const estado = parametros.get('estado')
  return {
    busqueda: parametros.get('q') ?? '',
    proveedorFiltro: parametros.get('proveedor') ?? '',
    filtroStock: estado === 'bajo' || estado === 'cero' ? estado : parametros.get('bajoStock') === '1' ? 'bajo' : '',
  }
}

/** Filtros → URL (solo los que tienen valor). */
function escribirFiltros({ busqueda, proveedorFiltro, filtroStock }: Filtros): URLSearchParams {
  const parametros = new URLSearchParams()
  if (busqueda) parametros.set('q', busqueda)
  if (proveedorFiltro) parametros.set('proveedor', proveedorFiltro)
  if (filtroStock) parametros.set('estado', filtroStock)
  return parametros
}

// ---------- Vista Tabla / Tarjetas (se recuerda en este navegador) ----------
type Vista = 'tabla' | 'tarjetas'
const CLAVE_VISTA = 'vistaProductos'

function leerVista(): Vista {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'tarjetas' ? 'tarjetas' : 'tabla'
  } catch {
    return 'tabla' // localStorage bloqueado (modo privado estricto): vista por defecto
  }
}

const OPCIONES_VISTA: { valor: Vista; etiqueta: string; icono: LucideIcon }[] = [
  { valor: 'tabla', etiqueta: 'Tabla', icono: Rows3 },
  { valor: 'tarjetas', etiqueta: 'Tarjetas', icono: LayoutGrid },
]

export function ProductosPage() {
  const toast = useToast()
  const productos = useApi(productosService.getAll)
  const proveedores = useApi(proveedoresService.getAll)

  const [formulario, setFormulario] = useState<EstadoFormulario>(null)
  const [aEliminar, setAEliminar] = useState<Producto | null>(null)
  const [importando, setImportando] = useState(false)

  const [vista, setVista] = useState<Vista>(leerVista)
  function cambiarVista(nueva: Vista) {
    setVista(nueva)
    try {
      localStorage.setItem(CLAVE_VISTA, nueva)
    } catch {
      // Sin localStorage la preferencia dura hasta recargar: no es grave.
    }
  }

  // ---------- Filtros ----------
  // La fuente de verdad es el estado de React (encola bien los cambios aunque se tipee rápido);
  // la URL solo lo refleja. Si escribiéramos directo en la URL con setSearchParams(prev => ...),
  // dos cambios seguidos antes de un render leen un `prev` viejo y uno se pierde.
  const [parametros, setParametros] = useSearchParams()
  const [filtros, setFiltros] = useState<Filtros>(() => leerFiltros(parametros))
  const { busqueda, proveedorFiltro, filtroStock } = filtros
  const hayFiltros = Boolean(busqueda || proveedorFiltro || filtroStock)
  // Si el usuario pidió ver los de stock 0, ahí sí el 0 sin mínimo se pinta como alerta.
  const stockCeroEsAlerta = filtroStock === 'cero'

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
      .filter((p) => filtroStock !== 'bajo' || esBajoStock(p))
      .filter((p) => filtroStock !== 'cero' || p.stockActual <= 0)
      .sort((a, b) => compararTexto(a.nombre, b.nombre))
  }, [productos.data, busqueda, proveedorFiltro, filtroStock])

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
        accion={
          <div className="flex flex-wrap justify-center gap-2">
            <Boton variante="secundario" icono={FileSpreadsheet} onClick={() => setImportando(true)}>
              Importar Excel
            </Boton>
            <Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo producto</Boton>
          </div>
        }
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
  } else if (vista === 'tabla') {
    contenido = (
      <ProductosTabla
        productos={filtrados}
        idsActualizando={idsActualizando}
        stockCeroEsAlerta={stockCeroEsAlerta}
        onCambiarStock={cambiarStock}
        onEditar={(producto) => setFormulario({ producto })}
        onEliminar={setAEliminar}
      />
    )
  } else {
    contenido = (
      <ul className="grid gap-3 lg:grid-cols-2">
        {filtrados.map((producto) => (
          <ProductoCard
            key={producto.id}
            producto={producto}
            stockCeroEsAlerta={stockCeroEsAlerta}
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
        acciones={
          <>
            <Boton variante="secundario" icono={FileSpreadsheet} onClick={() => setImportando(true)}>
              Importar Excel
            </Boton>
            <Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo producto</Boton>
          </>
        }
      />

      {total > 0 && (
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-3" aria-hidden />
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
          <select
            aria-label="Filtrar por estado del stock"
            className={`${CLASE_INPUT} sm:w-44`}
            value={filtroStock}
            onChange={(e) => cambiarFiltro('filtroStock', e.target.value as FiltroStock)}
          >
            <option value="">Todo el stock</option>
            <option value="bajo">Bajo stock</option>
            <option value="cero">Stock 0</option>
          </select>
        </div>
      )}

      {total > 0 && (
        <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
          <p className="text-[13px] text-texto-3 tabular-nums">
            {hayFiltros && filtrados.length > 0 ? `Mostrando ${filtrados.length} de ${total}` : ''}
          </p>
          {/* Toggle discreto de vista: control segmentado chico, solo íconos en el celu. */}
          <div role="group" aria-label="Vista" className="flex rounded-lg border border-borde bg-app p-0.5">
            {OPCIONES_VISTA.map(({ valor, etiqueta, icono: Icono }) => (
              <button
                key={valor}
                type="button"
                aria-pressed={vista === valor}
                title={etiqueta}
                onClick={() => cambiarVista(valor)}
                className={`flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-acento ${
                  vista === valor ? 'bg-surface text-texto shadow-sm shadow-sombra' : 'text-texto-3 hover:text-texto'
                }`}
              >
                <Icono className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">{etiqueta}</span>
              </button>
            ))}
          </div>
        </div>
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
              <Link to="/proveedores" className="text-sm font-medium text-acento-texto transition-colors hover:text-acento-hover">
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

      <ImportarExcelModal
        entidad="productos"
        abierto={importando}
        onCerrar={() => setImportando(false)}
        onImportado={() => {
          productos.recargar()
          proveedores.recargar() // la importación puede haber creado proveedores
        }}
      />

      <ConfirmarDialog
        abierto={aEliminar !== null}
        titulo="Eliminar producto"
        mensaje={
          <>
            ¿Eliminar <strong className="font-medium text-texto">{aEliminar?.nombre}</strong>? Se borra definitivamente y no se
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
