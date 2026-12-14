import { ApiError } from '../services'

/**
 * Convierte los errores de validación del backend ({"Telefono": ["msg"]}, con nombres de C#)
 * a un objeto por campo del formulario ({ telefono: "msg" }, en camelCase como los DTOs de TS).
 */
export function erroresDeCampos(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}
  return Object.fromEntries(
    Object.entries(error.erroresPorCampo).map(([campo, mensajes]) => [
      campo.charAt(0).toLowerCase() + campo.slice(1),
      mensajes[0] ?? '',
    ]),
  )
}

/** Props de accesibilidad para un input dentro de <Campo>: lo marca inválido y lo asocia a su mensaje. */
export function propsAccesibles(id: string, error?: string, tieneAyuda = false) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || tieneAyuda ? `${id}-msg` : undefined,
  }
}
