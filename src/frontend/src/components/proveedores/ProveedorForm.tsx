// Formulario de alta y edición de proveedores.
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import {
  PROVEEDOR_RAZON_SOCIAL_MAX,
  TELEFONO_MENSAJE,
  TELEFONO_REGEX,
  type Proveedor,
  type ProveedorCreacion,
} from '../../types'
import { erroresDeCampos, propsAccesibles } from '../../utils/formularios'
import { Boton } from '../ui/Boton'
import { Campo } from '../ui/Campo'
import { CLASE_CHECKBOX, CLASE_INPUT } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'

interface ProveedorFormProps {
  inicial?: Proveedor
  onGuardar: (datos: ProveedorCreacion) => Promise<void>
  onCancelar: () => void
}

type Errores = Partial<Record<keyof ProveedorCreacion, string>>

/** Permite escribir "+54 9 11 4567-8901": se queda solo con los dígitos antes de validar y enviar. */
const soloDigitos = (valor: string) => valor.replace(/\D/g, '')

export function ProveedorForm({ inicial, onGuardar, onCancelar }: ProveedorFormProps) {
  const [razonSocial, setRazonSocial] = useState(inicial?.razonSocial ?? '')
  const [telefono, setTelefono] = useState(inicial?.telefono ?? '')
  const [esContraBoleta, setEsContraBoleta] = useState(inicial?.esContraBoleta ?? false)
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Mismas reglas que ProveedorCreacionDTO.
  function validar(): Errores {
    const e: Errores = {}
    if (!razonSocial.trim()) e.razonSocial = 'Ingresá la razón social.'
    else if (razonSocial.trim().length > PROVEEDOR_RAZON_SOCIAL_MAX)
      e.razonSocial = `Máximo ${PROVEEDOR_RAZON_SOCIAL_MAX} caracteres.`
    if (!soloDigitos(telefono)) e.telefono = 'Ingresá el teléfono.'
    else if (!TELEFONO_REGEX.test(soloDigitos(telefono))) e.telefono = TELEFONO_MENSAJE
    return e
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (guardando) return

    const nuevosErrores = validar()
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await onGuardar({ razonSocial: razonSocial.trim(), telefono: soloDigitos(telefono), esContraBoleta })
    } catch (error) {
      setErrores(erroresDeCampos(error))
      setErrorGeneral(obtenerMensajeError(error))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Campo etiqueta="Razón social" htmlFor="proveedor-razon" error={errores.razonSocial}>
        <input
          {...propsAccesibles('proveedor-razon', errores.razonSocial)}
          className={CLASE_INPUT}
          value={razonSocial}
          maxLength={PROVEEDOR_RAZON_SOCIAL_MAX}
          onChange={(e) => setRazonSocial(e.target.value)}
          placeholder="Ej: Distribuidora San Martín S.R.L."
          autoFocus
        />
      </Campo>

      <Campo
        etiqueta="Teléfono de WhatsApp"
        htmlFor="proveedor-telefono"
        error={errores.telefono}
        ayuda="Con código de país, sin el 0 ni el 15. Ej: 5491112345678"
      >
        <input
          {...propsAccesibles('proveedor-telefono', errores.telefono, true)}
          className={CLASE_INPUT}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          placeholder="5491112345678"
        />
      </Campo>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3 transition-colors hover:border-zinc-700">
        <input
          type="checkbox"
          className={`mt-0.5 ${CLASE_CHECKBOX}`}
          checked={esContraBoleta}
          onChange={(e) => setEsContraBoleta(e.target.checked)}
        />
        <span>
          <span className="block text-sm font-medium text-zinc-200">Contra boleta</span>
          <span className="mt-0.5 block text-xs text-zinc-500">Se le paga al recibir la factura, no por adelantado.</span>
        </span>
      </label>

      {errorGeneral && <AvisoError mensaje={errorGeneral} />}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          {inicial ? 'Guardar cambios' : 'Crear proveedor'}
        </Boton>
      </div>
    </form>
  )
}
