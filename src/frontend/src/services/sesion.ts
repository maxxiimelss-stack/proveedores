// Única fuente de verdad de la sesión: guarda el JWT en localStorage y avisa a quien escuche
// (React con useSyncExternalStore, otras pestañas con el evento "storage").
//
// ¿Por qué localStorage y no una cookie httpOnly? El frontend (Vercel) y la API (MonsterASP) están
// en dominios distintos: una cookie cross-site obliga a SameSite=None + CORS con credenciales + CSRF.
// Con un Bearer token el flujo es simple; el costo es que un XSS podría leer el token, por eso
// expira solo (ExpiracionHoras en el backend) y React escapa todo lo que renderiza.
import type { Sesion } from '../types'

const CLAVE = 'stockcontrol.sesion'

const oyentes = new Set<() => void>()

// Cache del snapshot: useSyncExternalStore exige devolver el MISMO objeto si nada cambió,
// si no, entra en un loop de renders. Solo re-parseamos cuando cambia el texto guardado.
let crudoCacheado: string | null = null
let sesionCacheada: Sesion | null = null

function avisar() {
  oyentes.forEach((oyente) => oyente())
}

function expiro(sesion: Sesion): boolean {
  return new Date(sesion.expiracion).getTime() <= Date.now()
}

/** Sesión vigente o null (si no hay, está corrupta o ya expiró). */
export function obtenerSesion(): Sesion | null {
  const crudo = localStorage.getItem(CLAVE)
  if (crudo !== crudoCacheado) {
    crudoCacheado = crudo
    try {
      sesionCacheada = crudo ? (JSON.parse(crudo) as Sesion) : null
    } catch {
      sesionCacheada = null
    }
  }
  if (sesionCacheada && expiro(sesionCacheada)) return null
  return sesionCacheada
}

export function obtenerToken(): string | null {
  return obtenerSesion()?.token ?? null
}

export function guardarSesion(sesion: Sesion) {
  localStorage.setItem(CLAVE, JSON.stringify(sesion))
  avisar()
}

export function cerrarSesion() {
  if (localStorage.getItem(CLAVE) === null) return
  localStorage.removeItem(CLAVE)
  avisar()
}

/** Para useSyncExternalStore. También escucha cambios hechos en otras pestañas. */
export function suscribirSesion(oyente: () => void): () => void {
  oyentes.add(oyente)
  const alCambiarStorage = (evento: StorageEvent) => {
    if (evento.key === CLAVE || evento.key === null) oyente()
  }
  window.addEventListener('storage', alCambiarStorage)
  return () => {
    oyentes.delete(oyente)
    window.removeEventListener('storage', alCambiarStorage)
  }
}
