// "Recibir mercadería" de un pedido: por cada producto, cuánto ENTRA AL STOCK (en la unidad del producto)
// y, opcionalmente, el precio unitario que figura en el remito. Con IVA y descuento (precargados del
// proveedor) se calcula en vivo el COSTO FINAL REAL, que es el que se guarda en el producto.
// Viene precargado con lo pedido: en el caso normal es un solo click.
// Excepción: si se pidió en otra unidad (ej: 2 cajas de un producto que se cuenta en kg), el campo
// arranca vacío y es obligatorio, para no sumar "2" kg por error.
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import type { Pedido, Proveedor, RecepcionPedido } from '../../types'
import { cantidadComoTexto, formatearCantidad, parsearCantidad } from '../../utils/cantidades'
import { costoReal, parsearPorcentaje, parsearPrecio, redondearMoneda } from '../../utils/costos'
import { formatearMoneda } from '../../utils/formato'
import { sonEquivalentes } from '../../utils/unidades'
import { Boton } from '../ui/Boton'
import { PieFormulario } from '../ui/PieFormulario'
import { CLASE_INPUT } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'
import { armarOpciones, opcionesIniciales, type OpcionesRecepcion } from '../../utils/opcionesRecepcion'
import { PanelCuentaCorriente, PanelImpuestos } from './OpcionesRecepcion'

interface RecepcionFormProps {
  pedido: Pedido
  /** Para precargar IVA, descuento y "contra boleta". */
  proveedor: Proveedor | undefined
  onConfirmar: (recepcion: RecepcionPedido) => Promise<void>
  onCancelar: () => void
}

interface FilaRecepcion {
  pedidoItemId: number
  nombre: string
  cantidadPedida: number
  /** Unidad con la que se pidió. */
  unidadPedida: string | null
  /** Unidad en la que se cuenta el stock del producto. */
  unidadStock: string | null
  /** true si hay que convertir (pedido en cajas, stock en kg). */
  convertir: boolean
  /** Costo actual del ítem: se mantiene si no se carga precio de remito. */
  costoActual: number
  // Strings porque es lo que manejan los <input>.
  cantidad: string
  /** Precio unitario del remito. Vacío = mantener el costo actual. */
  precioPapel: string
}

export function RecepcionForm({ pedido, proveedor, onConfirmar, onCancelar }: RecepcionFormProps) {
  const [filas, setFilas] = useState<FilaRecepcion[]>(() =>
    pedido.items.map((item) => {
      const convertir = !sonEquivalentes(item.unidad, item.unidadProducto)
      return {
        pedidoItemId: item.id,
        nombre: item.nombreProducto,
        cantidadPedida: item.cantidadPedida,
        unidadPedida: item.unidad,
        unidadStock: item.unidadProducto,
        convertir,
        costoActual: item.precioCostoUnitario,
        cantidad: convertir ? '' : String(item.cantidadPedida).replace('.', ','),
        precioPapel: '',
      }
    }),
  )
  const [opciones, setOpciones] = useState<OpcionesRecepcion>(() => opcionesIniciales(proveedor))
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function cambiar(pedidoItemId: number, campo: 'cantidad' | 'precioPapel', valor: string) {
    setFilas((previas) => previas.map((f) => (f.pedidoItemId === pedidoItemId ? { ...f, [campo]: valor } : f)))
  }

  // Con un descuento inválido mientras se escribe, la vista previa usa 0 (el submit lo frena igual).
  const descuento = parsearPorcentaje(opciones.descuento) ?? 0

  /** Costo unitario que va a quedar: el real calculado si hay precio de remito, si no el actual. */
  const costoFinal = (f: FilaRecepcion) => {
    const papel = parsearPrecio(f.precioPapel)
    return papel !== null ? costoReal(papel, opciones.iva, descuento) : f.costoActual
  }

  const total = redondearMoneda(filas.reduce((suma, f) => suma + (parsearCantidad(f.cantidad) ?? 0) * costoFinal(f), 0))

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return

    // Con conversión de unidades, vacío NO cuenta como 0: hay que decir explícitamente cuánto entra.
    const sinConvertir = filas.find((f) => f.convertir && !f.cantidad.trim())
    if (sinConvertir) {
      setError(`Cargá cuánto entra al stock de "${sinConvertir.nombre}" (en ${sinConvertir.unidadStock ?? 'unidades'}). Si no llegó, poné 0.`)
      return
    }
    const invalida = filas.find((f) => parsearCantidad(f.cantidad) === null || (f.precioPapel.trim() && parsearPrecio(f.precioPapel) === null))
    if (invalida) {
      setError(`Revisá "${invalida.nombre}": la cantidad va de 0 en adelante (2 · 0,5 · 1/2) y el precio con hasta 2 decimales.`)
      return
    }
    const armadas = armarOpciones(opciones)
    if (!armadas.ok) {
      setError(armadas.error)
      return
    }

    const recepcion: RecepcionPedido = {
      ...armadas.valor,
      items: filas.map((f) => ({
        pedidoItemId: f.pedidoItemId,
        cantidadRecibida: parsearCantidad(f.cantidad)!,
        // Solo si se cargó: así el backend actualiza el costo únicamente de lo que trae precio de remito.
        precioPapel: parsearPrecio(f.precioPapel) ?? undefined,
      })),
    }

    setEnviando(true)
    setError(null)
    try {
      await onConfirmar(recepcion)
    } catch (e) {
      setError(obtenerMensajeError(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-texto-2">
        Ajustá lo que llegó de verdad. Si cargás el precio del remito, se calcula el costo real con IVA y descuento y se
        actualiza en el producto.
      </p>

      <PanelImpuestos valor={opciones} onCambiar={(c) => setOpciones((o) => ({ ...o, ...c }))} />

      <ul className="flex flex-col divide-y divide-borde rounded-lg border border-borde">
        {filas.map((f) => {
          const cantidad = parsearCantidad(f.cantidad)
          const papel = parsearPrecio(f.precioPapel)
          const papelInvalido = f.precioPapel.trim() !== '' && papel === null
          const final = costoFinal(f)
          const unidadStock = f.unidadStock ?? 'unidades'
          return (
            <li key={f.pedidoItemId} className="flex flex-col gap-2 p-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium text-texto">{f.nombre}</p>
                <p className="shrink-0 text-xs text-texto-3 tabular-nums">
                  Pedido: {cantidadComoTexto(f.cantidadPedida)}
                  {f.unidadPedida && ` ${f.unidadPedida}`}
                </p>
              </div>
              {f.convertir && (
                <p className="text-xs text-aviso">
                  Se pidió en {f.unidadPedida ?? 'unidades sueltas'} pero el stock se cuenta en {unidadStock}: cargá cuánto entra en{' '}
                  {unidadStock}.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs text-texto-3">
                  Entra al stock ({unidadStock})
                  <input
                    className={`${CLASE_INPUT} cifra`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={f.convertir ? `¿Cuántos ${unidadStock}?` : '0'}
                    value={f.cantidad}
                    aria-invalid={cantidad === null || undefined}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => cambiar(f.pedidoItemId, 'cantidad', e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-texto-3">
                  Precio remito por {f.unidadStock ?? 'unidad'}
                  <input
                    className={`${CLASE_INPUT} cifra`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={`Actual ${formatearMoneda(f.costoActual)}`}
                    value={f.precioPapel}
                    aria-invalid={papelInvalido || undefined}
                    onChange={(e) => cambiar(f.pedidoItemId, 'precioPapel', e.target.value)}
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                {/* "Faltaron / de más" solo tiene sentido si lo pedido y lo recibido están en la misma unidad. */}
                <span className="text-aviso">
                  {!f.convertir && cantidad !== null && cantidad !== f.cantidadPedida
                    ? cantidad < f.cantidadPedida
                      ? `Faltaron ${formatearCantidad(f.cantidadPedida - cantidad)}`
                      : `Vinieron ${formatearCantidad(cantidad - f.cantidadPedida)} de más`
                    : ''}
                </span>
                <span className="text-texto-3 tabular-nums">
                  {papel !== null ? (
                    <>
                      Costo final real{' '}
                      <strong className="cifra font-medium text-texto">{formatearMoneda(final)}</strong>
                      {final !== f.costoActual && <> (antes {formatearMoneda(f.costoActual)})</>}
                    </>
                  ) : (
                    <>Mantiene costo {formatearMoneda(f.costoActual)}</>
                  )}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between rounded-lg bg-elevated px-3 py-2.5 text-sm">
        <span className="text-texto-2">Costo real de la recepción</span>
        <span className="cifra text-base font-medium text-texto">{formatearMoneda(total)}</span>
      </div>

      <PanelCuentaCorriente
        valor={opciones}
        onCambiar={(c) => setOpciones((o) => ({ ...o, ...c }))}
        total={total}
        esContraBoleta={proveedor?.esContraBoleta ?? false}
      />

      {error && <AvisoError mensaje={error} />}

      {/* Pie fijo: con muchos ítems, "Confirmar recepción" queda siempre a mano sin scrollear hasta el final. */}
      <PieFormulario>
        <Boton variante="secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={enviando}>
          Confirmar recepción
        </Boton>
      </PieFormulario>
    </form>
  )
}
