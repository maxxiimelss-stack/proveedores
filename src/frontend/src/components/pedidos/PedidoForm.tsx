// Formulario de alta y edición de pedidos.
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import { PEDIDO_MONTO_MINIMO, type Pedido, type PedidoCreacion, type Proveedor } from '../../types'
import { aInputFechaHora, desdeInputFechaHora } from '../../utils/fechas'
import { erroresDeCampos, propsAccesibles } from '../../utils/formularios'
import { Boton } from '../ui/Boton'
import { PieFormulario } from '../ui/PieFormulario'
import { Campo } from '../ui/Campo'
import { CLASE_INPUT } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'

interface PedidoFormProps {
  inicial?: Pedido
  proveedores: Proveedor[]
  onGuardar: (datos: PedidoCreacion) => Promise<void>
  onCancelar: () => void
}

type Errores = Partial<Record<keyof PedidoCreacion, string>>

/** Monto con hasta 2 decimales (la columna es decimal(18,2)). */
const MONTO_REGEX = /^\d+(\.\d{1,2})?$/

export function PedidoForm({ inicial, proveedores, onGuardar, onCancelar }: PedidoFormProps) {
  const fechaInicial = inicial ? aInputFechaHora(inicial.fecha) : ''

  const [proveedorId, setProveedorId] = useState(
    String(inicial?.proveedorId ?? (proveedores.length === 1 ? proveedores[0].id : '')),
  )
  const [monto, setMonto] = useState(inicial ? String(inicial.montoTotal) : '')
  const [fecha, setFecha] = useState(fechaInicial)
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Mismas reglas que PedidoCreacionDTO: Range(0.01, ...) y ProveedorId requerido.
  function validar(): Errores {
    const e: Errores = {}
    if (!proveedorId) e.proveedorId = 'Elegí un proveedor.'
    if (!monto.trim()) e.montoTotal = 'Ingresá el monto.'
    else if (!MONTO_REGEX.test(monto.trim())) e.montoTotal = 'Ingresá un número con hasta 2 decimales.'
    else if (Number(monto) < PEDIDO_MONTO_MINIMO) e.montoTotal = 'El monto debe ser mayor a 0.'
    if (fecha && Number.isNaN(new Date(fecha).getTime())) e.fecha = 'La fecha no es válida.'
    return e
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (guardando) return

    const nuevosErrores = validar()
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    const datos: PedidoCreacion = { proveedorId: Number(proveedorId), montoTotal: Number(monto) }
    // La fecha solo se manda si el usuario la cargó o la cambió. Si no va, el backend usa
    // "ahora" en el alta y conserva la fecha original en la edición (sin perder los segundos).
    if (fecha && fecha !== fechaInicial) datos.fecha = desdeInputFechaHora(fecha)

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await onGuardar(datos)
    } catch (error) {
      setErrores(erroresDeCampos(error))
      setErrorGeneral(obtenerMensajeError(error))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Campo etiqueta="Proveedor" htmlFor="pedido-proveedor" error={errores.proveedorId}>
        <select
          {...propsAccesibles('pedido-proveedor', errores.proveedorId)}
          className={CLASE_INPUT}
          value={proveedorId}
          onChange={(e) => setProveedorId(e.target.value)}
        >
          <option value="">Elegí un proveedor...</option>
          {proveedores.map((p) => (
            <option key={p.id} value={p.id}>
              {p.razonSocial}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Monto total (ARS)" htmlFor="pedido-monto" error={errores.montoTotal}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-texto-3">$</span>
          <input
            {...propsAccesibles('pedido-monto', errores.montoTotal)}
            className={`${CLASE_INPUT} pl-7`}
            type="number"
            inputMode="decimal"
            min={PEDIDO_MONTO_MINIMO}
            step="0.01"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="0,00"
          />
        </div>
      </Campo>

      <Campo
        etiqueta="Fecha y hora"
        htmlFor="pedido-fecha"
        error={errores.fecha}
        ayuda={inicial ? 'En tu hora local.' : 'Opcional: si la dejás vacía se usa la fecha y hora actual.'}
      >
        <input
          {...propsAccesibles('pedido-fecha', errores.fecha, true)}
          className={CLASE_INPUT}
          type="datetime-local"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      </Campo>

      {errorGeneral && <AvisoError mensaje={errorGeneral} />}

      <PieFormulario>
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          {inicial ? 'Guardar cambios' : 'Registrar pedido'}
        </Boton>
      </PieFormulario>
    </form>
  )
}
