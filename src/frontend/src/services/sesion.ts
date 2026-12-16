// Única fuente de verdad de la sesión: guarda el JWT en localStorage y avisa a quien escuche
// (React con useSyncExternalStore, otras pestañas con el evento "storage").
//
// ¿Por qué localStorage y no una cookie httpOnly? El frontend (Vercel) y la API (MonsterASP) están
// en dominios distintos: una cookie cross-site obliga a SameSite=None + CORS con credenciales + CSRF.
// Con un Bearer token el flujo es simple; el costo es que un XSS podría leer el token, por eso
// expira solo (ExpiracionHoras en el backend) y React escapa todo lo que renderiza.
import type { Sesion } from '../types'

const CLAVE = 'stockcontrol.sesion'
/** Marca (por pestaña) de que la sesión se cortó por vencimiento: el login la usa para avisarlo. */
const CLAVE_VENCIDA = 'stockcontrol.sesionVencida'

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
  sessionStorage.removeItem(CLAVE_VENCIDA)
  localStorage.setItem(CLAVE, JSON.stringify(sesion))
  avisar()
}

/** Cierre manual (botón "Cerrar sesión"): sin aviso de vencimiento. */
export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_VENCIDA)
  if (localStorage.getItem(CLAVE) === null) return
  localStorage.removeItem(CLAVE)
  avisar()
}

/**
 * El backend rechazó el token (401): venció, se cambió la clave del servidor o el usuario fue eliminado.
 * Borra el token y deja la marca para que el login explique por qué te sacó. RutaProtegida redirige sola.
 */
export function vencerSesion() {
  sessionStorage.setItem(CLAVE_VENCIDA, '1')
  localStorage.removeItem(CLAVE)
  avisar()
}

/** true si la sesión terminó por vencimiento (marcada por un 401, o guardada pero ya expirada). */
export function sesionVencio(): boolean {
  if (sessionStorage.getItem(CLAVE_VENCIDA) === '1') return true
  const crudo = localStorage.getItem(CLAVE)
  if (!crudo) return false
  try {
    return expiro(JSON.parse(crudo) as Sesion)
  } catch {
    return false
  }
}

/** Para useSyncExternalStore. También escucha cambios hechos en otras pestañas. */
export function suscribirSesion(oyente: () => void): () => void {
  oyentes.add(oyente)
  const alCambiarStorage = (evento: StorageEvent) => {
    if (evento.key === CLAVE || evento.key === null) oyente()
  }
  window.addEventListener('storage', alCambiarStorage)
  // El vencimiento no dispara ningún evento: si la app queda abierta horas, se re-chequea cada 30 s y
  // al volver a la pestaña. obtenerSesion() pasa a devolver null y RutaProtegida manda al login.
  const intervalo = window.setInterval(oyente, 30_000)
  const alVolver = () => document.visibilityState === 'visible' && oyente()
  document.addEventListener('visibilitychange', alVolver)
  return () => {
    oyentes.delete(oyente)
    window.removeEventListener('storage', alCambiarStorage)
    window.clearInterval(intervalo)
    document.removeEventListener('visibilitychange', alVolver)
  }
}
