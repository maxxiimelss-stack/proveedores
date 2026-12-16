// Recepción DIRECTA: llegó una boleta sin pedido previo. Se elige el proveedor, se agregan los productos
// que vinieron con su cantidad y precio de remito, y se confirma igual que la recepción de un pedido
// (mismo cálculo de costo real y mismo puente a la Cuenta Corriente). El backend crea un pedido ya Recibido.
import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useApi } from '../../hooks/useApi'
import { obtenerMensajeError, productosService } from '../../services'
import type { Producto, Proveedor, RecepcionDirecta } from '../../types'
import { parsearCantidad } from '../../utils/cantidades'
import { costoReal, parsearPorcentaje, parsearPrecio, redondearMoneda } from '../../utils/costos'
import { formatearMoneda } from '../../utils/formato'
import { coincide, compararTexto } from '../../utils/texto'
import { Boton } from '../ui/Boton'
import { PieFormulario } from '../ui/PieFormulario'
import { Buscador } from '../ui/Buscador'
import { CLASE_INPUT } from '../ui/estilos'
import { AvisoError, EstadoCargando, EstadoError } from '../ui/Estados'
import { armarOpciones, opcionesIniciales, type OpcionesRecepcion } from '../../utils/opcionesRecepcion'
import { PanelCuentaCorriente, PanelImpuestos } from './OpcionesRecepcion'
import { SelectorProveedor } from './SelectorProveedor'

interface RecepcionDirectaFormProps {
  proveedores: Proveedor[]
  onConfirmar: (recepcion: RecepcionDirecta) => Promise<void>
  onCancelar: () => void
}

interface FilaDirecta {
  producto: Producto
  cantidad: string
  precioPapel: string
}

export function RecepcionDirectaForm({ proveedores, onConfirmar, onCancelar }: RecepcionDirectaFormProps) {
  const productos = useApi(productosService.getAll)
  const [proveedorId, setProveedorId] = useState<number | null>(null)
  const [filas, setFilas] = useState<FilaDirecta[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [opciones, setOpciones] = useState<OpcionesRecepcion>(() => opcionesIniciales(undefined))
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const proveedor = proveedores.find((p) => p.id === proveedorId)

  function elegirProveedor(id: number | null) {
    // Cambiar de proveedor arranca de cero: los productos y las condiciones son de cada proveedor.
    setProveedorId(id)
    setFilas([])
    setBusqueda('')
    setOpciones(opcionesIniciales(proveedores.find((p) => p.id === id)))
    setError(null)
  }

  const delProveedor = (productos.data ?? []).filter((p) => p.proveedorId === proveedorId)
  const sugerencias = busqueda.trim()
    ? delProveedor
        .filter((p) => coincide(p.nombre, busqueda) && !filas.some((f) => f.producto.id === p.id))
        .sort((a, b) => compararTexto(a.nombre, b.nombre))
        .slice(0, 8)
    : []

  function agregar(producto: Producto) {
    setFilas((previas) => [...previas, { producto, cantidad: '', precioPapel: '' }])
    setBusqueda('')
  }

  function cambiar(productoId: number, campo: 'cantidad' | 'precioPapel', valor: string) {
    setFilas((previas) => previas.map((f) => (f.producto.id === productoId ? { ...f, [campo]: valor } : f)))
  }

  const descuento = parsearPorcentaje(opciones.descuento) ?? 0
  const costoFinal = (f: FilaDirecta) => {
    const papel = parsearPrecio(f.precioPapel)
    return papel !== null ? costoReal(papel, opciones.iva, descuento) : f.producto.precioCosto
  }
  const total = redondearMoneda(filas.reduce((suma, f) => suma + (parsearCantidad(f.cantidad) ?? 0) * costoFinal(f), 0))

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando || !proveedorId) return

    if (filas.length === 0) {
      setError('Agregá al menos un producto.')
      return
    }
    const invalida = filas.find((f) => {
      const cantidad = parsearCantidad(f.cantidad)
      return !cantidad || (f.precioPapel.trim() && parsearPrecio(f.precioPapel) === null)
    })
    if (invalida) {
      setError(`Revisá "${invalida.producto.nombre}": la cantidad tiene que ser mayor a 0 y el precio con hasta 2 decimales.`)
      return
    }
    const armadas = armarOpciones(opciones)
    if (!armadas.ok) {
      setError(armadas.error)
      return
    }

    setEnviando(true)
    setError(null)
    try {
      await onConfirmar({
        ...armadas.valor,
        proveedorId,
        items: filas.map((f) => ({
          productoId: f.producto.id,
          cantidad: parsearCantidad(f.cantidad)!,
          precioPapel: parsearPrecio(f.precioPapel) ?? undefined,
        })),
      })
    } catch (e) {
      setError(obtenerMensajeError(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <SelectorProveedor proveedores={proveedores} seleccionado={proveedor ?? null} onElegir={elegirProveedor} />

      {proveedor &&
        (productos.error && !productos.data ? (
          <EstadoError mensaje={productos.error} onReintentar={productos.recargar} />
        ) : !productos.data ? (
          <EstadoCargando texto="Cargando productos..." />
        ) : (
          <>
            <PanelImpuestos valor={opciones} onCambiar={(c) => setOpciones((o) => ({ ...o, ...c }))} />

            <div className="flex flex-col gap-2">
              <Buscador
                valor={busqueda}
                onCambiar={setBusqueda}
                placeholder={`Agregar producto de ${proveedor.razonSocial}...`}
                etiqueta="Buscar producto para agregar"
              />
              {busqueda.trim() && (
                <ul className="max-h-56 divide-y divide-borde overflow-y-auto rounded-lg border border-borde bg-surface">
                  {sugerencias.length === 0 ? (
                    <li className="px-3 py-2.5 text-sm text-texto-3">
                      {delProveedor.length === 0 ? 'Este proveedor no tiene productos cargados.' : 'Ningún producto coincide.'}
                    </li>
                  ) : (
                    sugerencias.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => agregar(p)}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-none"
                        >
                          <Plus className="size-4 shrink-0 text-texto-3" aria-hidden />
                          <span className="min-w-0 flex-1 truncate text-texto">{p.nombre}</span>
                          <span className="shrink-0 text-xs text-texto-3 tabular-nums">{formatearMoneda(p.precioCosto)}</span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>

            {filas.length > 0 && (
              <ul className="flex flex-col divide-y divide-borde rounded-lg border border-borde">
                {filas.map((f) => {
                  const cantidad = parsearCantidad(f.cantidad)
                  const papel = parsearPrecio(f.precioPapel)
                  const unidad = f.producto.unidadDefecto ?? 'unidades'
                  return (
                    <li key={f.producto.id} className="flex flex-col gap-2 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-medium text-texto">{f.producto.nombre}</p>
                        <Boton
                          variante="fantasma"
                          icono={Trash2}
                          aria-label={`Quitar ${f.producto.nombre}`}
                          onClick={() => setFilas((previas) => previas.filter((x) => x.producto.id !== f.producto.id))}
                          className="-my-1.5 -mr-1.5"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex flex-col gap-1 text-xs text-texto-3">
                          Cantidad ({unidad})
                          <input
                            className={`${CLASE_INPUT} cifra`}
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="0"
                            autoFocus
                            value={f.cantidad}
                            aria-invalid={(f.cantidad.trim() !== '' && !cantidad) || undefined}
                            onChange={(e) => cambiar(f.producto.id, 'cantidad', e.target.value)}
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs text-texto-3">
                          Precio remito por {f.producto.unidadDefecto ?? 'unidad'}
                          <input
                            className={`${CLASE_INPUT} cifra`}
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder={`Actual ${formatearMoneda(f.producto.precioCosto)}`}
                            value={f.precioPapel}
                            aria-invalid={(f.precioPapel.trim() !== '' && papel === null) || undefined}
                            onChange={(e) => cambiar(f.producto.id, 'precioPapel', e.target.value)}
                          />
                        </label>
                      </div>
                      <p className="text-right text-xs text-texto-3 tabular-nums">
                        {papel !== null ? (
                          <>
                            Costo final real <strong className="cifra font-medium text-texto">{formatearMoneda(costoFinal(f))}</strong>
                          </>
                        ) : (
                          <>Mantiene costo {formatearMoneda(f.producto.precioCosto)}</>
                        )}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}

            <div className="flex items-center justify-between rounded-lg bg-elevated px-3 py-2.5 text-sm">
              <span className="text-texto-2">Costo real de la recepción</span>
              <span className="cifra text-base font-medium text-texto">{formatearMoneda(total)}</span>
            </div>

            <PanelCuentaCorriente
              valor={opciones}
              onCambiar={(c) => setOpciones((o) => ({ ...o, ...c }))}
              total={total}
              esContraBoleta={proveedor.esContraBoleta}
            />
          </>
        ))}

      {error && <AvisoError mensaje={error} />}

      {/* Pie fijo: con muchos ítems, "Confirmar recepción" queda siempre a mano sin scrollear hasta el final. */}
      <PieFormulario>
        <Boton variante="secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={enviando} disabled={!proveedor || filas.length === 0}>
          Confirmar recepción
        </Boton>
      </PieFormulario>
    </form>
  )
}
