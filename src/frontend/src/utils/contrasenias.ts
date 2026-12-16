import { PASSWORD_MAX_BYTES, PASSWORD_MIN } from '../types'

export interface ErroresPassword {
  password?: string
  confirmacion?: string
}

/** Valida una contraseña NUEVA y su repetición, con las mismas reglas que el backend. */
export function validarPasswordNueva(password: string, confirmacion: string): ErroresPassword {
  const e: ErroresPassword = {}
  if (!password) e.password = 'Ingresá la contraseña.'
  else if (password.length < PASSWORD_MIN) e.password = `Mínimo ${PASSWORD_MIN} caracteres.`
  // Bytes y no caracteres: una ñ o una tilde ocupan 2.
  else if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) e.password = 'La contraseña es demasiado larga.'

  if (!confirmacion) e.confirmacion = 'Repetí la contraseña.'
  else if (confirmacion !== password) e.confirmacion = 'Las contraseñas no coinciden.'
  return e
}
