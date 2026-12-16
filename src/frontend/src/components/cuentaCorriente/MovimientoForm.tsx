// Formulario único para registrar una factura, un pago o una nota de crédito: los tres tienen la misma forma
// (monto, fecha, texto libre y una referencia), solo cambian las etiquetas. En el pago, la referencia es el
// medio de pago (Efectivo / Transferencia / Otro) y se elige con botones en vez de escribirse.
// La página convierte DatosMovimiento al DTO que corresponde (FacturaCreacion, PagoCreacion o NotaCreditoCreacion).
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import {
  MEDIOS_PAGO,
  MOVIMIENTO_DESCRIPCION_MAX,
  MOVIMIENTO_MONTO_MINIMO,
  MOVIMIENTO_REFERENCIA_MAX,
  type TipoMovimiento,
} from '../../types'
import { desdeInputFechaHora } from '../../utils/fechas'
import { erroresDeCampos, propsAccesibles } from '../../utils/formularios'
import { Boton } from '../ui/Boton'
import { Campo } from '../ui/Campo'
import { CLASE_INPUT } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'

/** Lo que el formulario entrega, ya validado y limpio. */
export interface DatosMovimiento {
  monto: number
  fecha?: string
  descripcion?: string
  referencia?: string
}

interface MovimientoFormProps {
  tipo: TipoMovimiento
  onGuardar: (datos: DatosMovimiento) => Promise<void>
  onCancelar: () => void
}

type Errores = Partial<Record<keyof DatosMovimiento, string>>

/** Textos que cambian según el tipo de movimiento. */
const TEXTOS = {
  Factura: {
    etiquetaDescripcion: 'Descripción',
    placeholderDescripcion: 'Ej: Mercadería de la semana',
    etiquetaReferencia: 'N° de comprobante',
    placeholderReferencia: 'Ej: A-0001-00012345',
    ayudaFecha: 'Fecha de la factura. Si la dejás vacía se usa la fecha y hora actual.',
    botonGuardar: 'Registrar factura',
  },
  Pago: {
    etiquetaDescripcion: 'Observación',
    placeholderDescripcion: 'Ej: Pago parcial de la factura 12345',
    etiquetaReferencia: 'Medio de pago',
    placeholderReferencia: '',
    ayudaFecha: 'Fecha del pago. Si la dejás vacía se usa la fecha y hora actual.',
    botonGuardar: 'Registrar pago',
  },
  NotaCredito: {
    etiquetaDescripcion: 'Motivo',
    placeholderDescripcion: 'Ej: Devolución de mercadería vencida',
    etiquetaReferencia: 'N° de nota de crédito',
    placeholderReferencia: 'Ej: NC-0001-00000123',
    ayudaFecha: 'Fecha de la nota. Si la dejás vacía se usa la fecha y hora actual.',
    botonGuardar: 'Registrar nota de crédito',
  },
} satisfies Record<TipoMovimiento, Record<string, string>>

/** Monto con hasta 2 decimales (la columna es decimal(18,2)). */
const MONTO_REGEX = /^\d+(\.\d{1,2})?$/

/**
 * El backend devuelve los errores con el nombre de SU propiedad (observacion, metodoPago, motivo...).
 * Los traducimos a los nombres de este formulario para pintarlos debajo del input correcto.
 */
function erroresDelBackend(error: unknown): Errores {
  const porCampo = erroresDeCampos(error)
  return {
    monto: porCampo.monto,
    fecha: porCampo.fecha,
    descripcion: porCampo.descripcion ?? porCampo.observacion ?? porCampo.motivo,
    referencia: porCampo.numeroComprobante ?? porCampo.metodoPago,
  }
}

export function MovimientoForm({ tipo, onGuardar, onCancelar }: MovimientoFormProps) {
  const textos = TEXTOS[tipo]
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [referencia, setReferencia] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Mismas reglas que FacturaCreacionDTO / PagoCreacionDTO.
  function validar(): Errores {
    const e: Errores = {}
    if (!monto.trim()) e.monto = 'Ingresá el monto.'
    else if (!MONTO_REGEX.test(monto.trim())) e.monto = 'Ingresá un número con hasta 2 decimales.'
    else if (Number(monto) < MOVIMIENTO_MONTO_MINIMO) e.monto = 'El monto debe ser mayor a 0.'
    if (fecha && Number.isNaN(new Date(fecha).getTime())) e.fecha = 'La fecha no es válida.'
    if (descripcion.trim().length > MOVIMIENTO_DESCRIPCION_MAX) e.descripcion = `Máximo ${MOVIMIENTO_DESCRIPCION_MAX} caracteres.`
    if (referencia.trim().length > MOVIMIENTO_REFERENCIA_MAX) e.referencia = `Máximo ${MOVIMIENTO_REFERENCIA_MAX} caracteres.`
    return e
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (guardando) return

    const nuevosErrores = validar()
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    // Los opcionales vacíos no se mandan (undefined no viaja en el JSON).
    const datos: DatosMovimiento = {
      monto: Number(monto),
      fecha: fecha ? desdeInputFechaHora(fecha) : undefined,
      descripcion: descripcion.trim() || undefined,
      referencia: referencia.trim() || undefined,
    }

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await onGuardar(datos)
    } catch (error) {
      setErrores(erroresDelBackend(error))
      setErrorGeneral(obtenerMensajeError(error))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Campo etiqueta="Monto (ARS)" htmlFor="movimiento-monto" error={errores.monto}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-texto-3">$</span>
          <input
            {...propsAccesibles('movimiento-monto', errores.monto)}
            className={`${CLASE_INPUT} pl-7`}
            type="number"
            inputMode="decimal"
            min={MOVIMIENTO_MONTO_MINIMO}
            step="0.01"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="0,00"
            autoFocus
          />
        </div>
      </Campo>

      <Campo etiqueta="Fecha y hora" htmlFor="movimiento-fecha" error={errores.fecha} ayuda={textos.ayudaFecha}>
        <input
          {...propsAccesibles('movimiento-fecha', errores.fecha, true)}
          className={CLASE_INPUT}
          type="datetime-local"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      </Campo>

      {tipo === 'Pago' ? (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[13px] font-medium text-texto-2">{textos.etiquetaReferencia} (opcional)</legend>
          <div className="flex flex-wrap gap-2">
            {MEDIOS_PAGO.map((medio) => {
              const activo = referencia === medio
              return (
                <button
                  key={medio}
                  type="button"
                  aria-pressed={activo}
                  // Tocar el elegido lo destilda: el medio de pago es opcional.
                  onClick={() => setReferencia(activo ? '' : medio)}
                  className={`h-9 rounded-lg border px-3 text-sm font-medium transition-colors ${
                    activo
                      ? 'border-acento bg-acento-suave text-acento-texto'
                      : 'border-borde bg-surface text-texto-2 hover:border-borde-fuerte hover:text-texto'
                  }`}
                >
                  {medio}
                </button>
              )
            })}
          </div>
          {errores.referencia && <p className="text-xs text-peligro">{errores.referencia}</p>}
        </fieldset>
      ) : (
        <Campo etiqueta={`${textos.etiquetaReferencia} (opcional)`} htmlFor="movimiento-referencia" error={errores.referencia}>
          <input
            {...propsAccesibles('movimiento-referencia', errores.referencia)}
            className={CLASE_INPUT}
            value={referencia}
            maxLength={MOVIMIENTO_REFERENCIA_MAX}
            onChange={(e) => setReferencia(e.target.value)}
            placeholder={textos.placeholderReferencia}
            autoComplete="off"
          />
        </Campo>
      )}

      <Campo etiqueta={`${textos.etiquetaDescripcion} (opcional)`} htmlFor="movimiento-descripcion" error={errores.descripcion}>
        <input
          {...propsAccesibles('movimiento-descripcion', errores.descripcion)}
          className={CLASE_INPUT}
          value={descripcion}
          maxLength={MOVIMIENTO_DESCRIPCION_MAX}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder={textos.placeholderDescripcion}
        />
      </Campo>

      {errorGeneral && <AvisoError mensaje={errorGeneral} />}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          {textos.botonGuardar}
        </Boton>
      </div>
    </form>
  )
}
