import { useSyncExternalStore } from 'react'
import { obtenerSesion, suscribirSesion } from '../services/sesion'

/** Sesión actual (o null). Re-renderiza al loguearse, al cerrar sesión o si cambia en otra pestaña. */
export function useSesion() {
  return useSyncExternalStore(suscribirSesion, obtenerSesion)
}
