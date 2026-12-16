// Formulario de alta y edición de proveedores.
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import {
  DESCUENTO_MAX,
  PROVEEDOR_RAZON_SOCIAL_MAX,
  TELEFONO_MENSAJE,
  TELEFONO_REGEX,
  type Proveedor,
  type ProveedorCreacion,
} from '../../types'
import { parsearPorcentaje } from '../../utils/costos'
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
  // String porque es lo que maneja el <input>; se acepta coma decimal ("8,5").
  const [descuento, setDescuento] = useState(inicial?.descuentoHabitual ? String(inicial.descuentoHabitual).replace('.', ',') : '')
  const [preciosSinIva, setPreciosSinIva] = useState(inicial?.preciosSinIva ?? false)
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
    if (parsearPorcentaje(descuento) === null) e.descuentoHabitual = `Ingresá un porcentaje de 0 a ${DESCUENTO_MAX} (hasta 2 decimales).`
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
      await onGuardar({
        razonSocial: razonSocial.trim(),
        telefono: soloDigitos(telefono),
        esContraBoleta,
        descuentoHabitual: parsearPorcentaje(descuento)!,
        preciosSinIva,
      })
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

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-borde bg-app p-3 transition-colors hover:border-borde-fuerte">
        <input
          type="checkbox"
          className={`mt-0.5 ${CLASE_CHECKBOX}`}
          checked={esContraBoleta}
          onChange={(e) => setEsContraBoleta(e.target.checked)}
        />
        <span>
          <span className="block text-sm font-medium text-texto">Contra boleta</span>
          <span className="mt-0.5 block text-xs text-texto-3">
            Se le paga al recibir la mercadería: la recepción propone registrar factura y pago juntos.
          </span>
        </span>
      </label>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-borde p-3">
        <legend className="px-1 text-[13px] font-medium text-texto-2">Precios del remito</legend>

        <Campo
          etiqueta="Descuento habitual (%)"
          htmlFor="proveedor-descuento"
          error={errores.descuentoHabitual}
          ayuda="Se precarga al recibir mercadería. Dejalo vacío si no hace descuento."
        >
          <input
            {...propsAccesibles('proveedor-descuento', errores.descuentoHabitual, true)}
            className={`${CLASE_INPUT} tabular-nums sm:max-w-40`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={descuento}
            onChange={(e) => setDescuento(e.target.value)}
            placeholder="Ej: 10"
          />
        </Campo>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className={`mt-0.5 ${CLASE_CHECKBOX}`}
            checked={preciosSinIva}
            onChange={(e) => setPreciosSinIva(e.target.checked)}
          />
          <span>
            <span className="block text-sm font-medium text-texto">Precios sin IVA</span>
            <span className="mt-0.5 block text-xs text-texto-3">
              Sus listas y remitos vienen netos: al recibir se precarga IVA 21%.
            </span>
          </span>
        </label>
      </fieldset>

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
