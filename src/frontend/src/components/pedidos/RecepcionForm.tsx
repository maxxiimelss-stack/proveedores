// "Recibir mercadería": por cada producto del pedido, cuánto llegó de verdad y (si cambió) a qué costo.
// Viene todo precargado con lo pedido, así en el caso normal es un solo click en "Confirmar recepción".
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import { PEDIDO_ITEM_CANTIDAD_MAX, type Pedido, type RecepcionPedido } from '../../types'
import { formatearMoneda } from '../../utils/formato'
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
  costoOriginal: number
  // Strings porque es lo que manejan los <input>.
  cantidad: string
  costo: string
}

/** Monto con hasta 2 decimales, igual que en el resto de los formularios. */
const MONTO_REGEX = /^\d+(\.\d{1,2})?$/

const cantidadValida = (valor: string) => {
  const n = Number(valor)
  return valor.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= PEDIDO_ITEM_CANTIDAD_MAX ? n : null
}
const costoValido = (valor: string) => (MONTO_REGEX.test(valor.trim()) ? Number(valor) : null)

export function RecepcionForm({ pedido, onConfirmar, onCancelar }: RecepcionFormProps) {
  const [filas, setFilas] = useState<FilaRecepcion[]>(() =>
    pedido.items.map((item) => ({
      pedidoItemId: item.id,
      nombre: item.nombreProducto,
      cantidadPedida: item.cantidadPedida,
      costoOriginal: item.precioCostoUnitario,
      cantidad: String(item.cantidadPedida),
      costo: String(item.precioCostoUnitario),
    })),
  )
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function cambiar(pedidoItemId: number, campo: 'cantidad' | 'costo', valor: string) {
    setFilas((previas) => previas.map((f) => (f.pedidoItemId === pedidoItemId ? { ...f, [campo]: valor } : f)))
  }

  const total = filas.reduce((suma, f) => suma + (cantidadValida(f.cantidad) ?? 0) * (costoValido(f.costo) ?? 0), 0)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return

    const invalida = filas.find((f) => cantidadValida(f.cantidad) === null || costoValido(f.costo) === null)
    if (invalida) {
      setError(`Revisá "${invalida.nombre}": la cantidad va de 0 en adelante y el costo con hasta 2 decimales.`)
      return
    }

    const recepcion: RecepcionPedido = {
      items: filas.map((f) => {
        const costo = costoValido(f.costo)!
        return {
          pedidoItemId: f.pedidoItemId,
          cantidadRecibida: cantidadValida(f.cantidad)!,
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
          const cantidad = cantidadValida(f.cantidad)
          const costo = costoValido(f.costo)
          const costoCambio = costo !== null && costo !== f.costoOriginal
          return (
            <li key={f.pedidoItemId} className="flex flex-col gap-2 p-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium text-zinc-100">{f.nombre}</p>
                <p className="shrink-0 text-xs text-zinc-500 tabular-nums">Pedido: {f.cantidadPedida}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs text-zinc-500">
                  Recibido
                  <input
                    className={`${CLASE_INPUT} tabular-nums`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={f.cantidad}
                    aria-invalid={cantidad === null || undefined}
                    onChange={(e) => cambiar(f.pedidoItemId, 'cantidad', e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-zinc-500">
                  <span>
                    Costo c/u{' '}
                    {costoCambio && <span className="text-amber-400">(antes {formatearMoneda(f.costoOriginal)})</span>}
                  </span>
                  <input
                    className={`${CLASE_INPUT} tabular-nums`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={f.costo}
                    aria-invalid={costo === null || undefined}
                    onChange={(e) => cambiar(f.pedidoItemId, 'costo', e.target.value)}
                  />
                </label>
              </div>
              {cantidad !== null && cantidad !== f.cantidadPedida && (
                <p className="text-xs text-amber-400/90">
                  {cantidad < f.cantidadPedida ? `Faltaron ${f.cantidadPedida - cantidad}` : `Vinieron ${cantidad - f.cantidadPedida} de más`}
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
