// "Recibir mercadería": por cada producto del pedido, cuánto ENTRA AL STOCK (en la unidad del producto)
// y, si cambió, a qué costo. Viene precargado con lo pedido: en el caso normal es un solo click.
// Excepción: si se pidió en otra unidad (ej: 2 cajas de un producto que se cuenta en kg), el campo
// arranca vacío y es obligatorio, para no sumar "2" kg por error.
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import type { Pedido, RecepcionPedido } from '../../types'
import { cantidadComoTexto, formatearCantidad, parsearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { sonEquivalentes } from '../../utils/unidades'
import { Boton } from '../ui/Boton'
import { CLASE_INPUT } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'

interface RecepcionFormProps {
  pedido: Pedido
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
  costoOriginal: number
  // Strings porque es lo que manejan los <input>.
  cantidad: string
  costo: string
}

/** Costo con hasta 2 decimales; acepta coma. */
const costoValido = (valor: string) => {
  const t = valor.trim().replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null
}

export function RecepcionForm({ pedido, onConfirmar, onCancelar }: RecepcionFormProps) {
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
        costoOriginal: item.precioCostoUnitario,
        cantidad: convertir ? '' : String(item.cantidadPedida).replace('.', ','),
        costo: String(item.precioCostoUnitario),
      }
    }),
  )
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function cambiar(pedidoItemId: number, campo: 'cantidad' | 'costo', valor: string) {
    setFilas((previas) => previas.map((f) => (f.pedidoItemId === pedidoItemId ? { ...f, [campo]: valor } : f)))
  }

  const total = filas.reduce((suma, f) => suma + (parsearCantidad(f.cantidad) ?? 0) * (costoValido(f.costo) ?? 0), 0)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return

    // Con conversión de unidades, vacío NO cuenta como 0: hay que decir explícitamente cuánto entra.
    const sinConvertir = filas.find((f) => f.convertir && !f.cantidad.trim())
    if (sinConvertir) {
      setError(`Cargá cuánto entra al stock de "${sinConvertir.nombre}" (en ${sinConvertir.unidadStock ?? 'unidades'}). Si no llegó, poné 0.`)
      return
    }
    const invalida = filas.find((f) => parsearCantidad(f.cantidad) === null || costoValido(f.costo) === null)
    if (invalida) {
      setError(`Revisá "${invalida.nombre}": la cantidad va de 0 en adelante (2 · 0,5 · 1/2) y el costo con hasta 2 decimales.`)
      return
    }

    const recepcion: RecepcionPedido = {
      items: filas.map((f) => {
        const costo = costoValido(f.costo)!
        return {
          pedidoItemId: f.pedidoItemId,
          cantidadRecibida: parsearCantidad(f.cantidad)!,
          // Solo se manda si cambió: así el backend actualiza el PrecioCosto únicamente de lo que vino con aumento.
          precioCosto: costo !== f.costoOriginal ? costo : undefined,
        }
      }),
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
      <p className="text-sm text-zinc-400">
        Ajustá lo que llegó de verdad. Si algo vino con otro costo, cambialo y se actualiza en el producto.
      </p>

      <ul className="flex flex-col divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {filas.map((f) => {
          const cantidad = parsearCantidad(f.cantidad)
          const costo = costoValido(f.costo)
          const costoCambio = costo !== null && costo !== f.costoOriginal
          const unidadStock = f.unidadStock ?? 'unidades'
          return (
            <li key={f.pedidoItemId} className="flex flex-col gap-2 p-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium text-zinc-100">{f.nombre}</p>
                <p className="shrink-0 text-xs text-zinc-500 tabular-nums">
                  Pedido: {cantidadComoTexto(f.cantidadPedida)}
                  {f.unidadPedida && ` ${f.unidadPedida}`}
                </p>
              </div>
              {f.convertir && (
                <p className="text-xs text-amber-400/90">
                  Se pidió en {f.unidadPedida ?? 'unidades sueltas'} pero el stock se cuenta en {unidadStock}: cargá cuánto entra en{' '}
                  {unidadStock}.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs text-zinc-500">
                  Entra al stock ({unidadStock})
                  <input
                    className={`${CLASE_INPUT} tabular-nums`}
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
                <label className="flex flex-col gap-1 text-xs text-zinc-500">
                  <span>
                    Costo por {f.unidadStock ?? 'unidad'}{' '}
                    {costoCambio && <span className="text-amber-400">(antes {formatearMoneda(f.costoOriginal)})</span>}
                  </span>
                  <input
                    className={`${CLASE_INPUT} tabular-nums`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={f.costo}
                    aria-invalid={costo === null || undefined}
                    onChange={(e) => cambiar(f.pedidoItemId, 'costo', e.target.value)}
                  />
                </label>
              </div>
              {/* "Faltaron / de más" solo tiene sentido si lo pedido y lo recibido están en la misma unidad. */}
              {!f.convertir && cantidad !== null && cantidad !== f.cantidadPedida && (
                <p className="text-xs text-amber-400/90">
                  {cantidad < f.cantidadPedida
                    ? `Faltaron ${formatearCantidad(f.cantidadPedida - cantidad)}`
                    : `Vinieron ${formatearCantidad(cantidad - f.cantidadPedida)} de más`}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-400">Costo real del pedido</span>
        <span className="font-semibold text-zinc-50 tabular-nums">{formatearMoneda(total)}</span>
      </div>

      {error && <AvisoError mensaje={error} />}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Boton variante="secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={enviando}>
          Confirmar recepción
        </Boton>
      </div>
    </form>
  )
}
