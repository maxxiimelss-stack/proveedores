// Tema claro / oscuro. La fuente de verdad es la clase "dark" en <html> (la lee el CSS, ver index.css),
// no un useState: así el script de index.html, este hook y cualquier pestaña quedan siempre de acuerdo.
// useSyncExternalStore es el hook de React para "suscribirse" a algo que vive fuera de React
// (como un evento de .NET: me suscribo, y cuando cambia, React vuelve a renderizar).
import { useCallback, useSyncExternalStore } from 'react'

export type Tema = 'claro' | 'oscuro'

const CLAVE = 'tema'
const EVENTO = 'cambio-tema'
const consultaSistema = () => window.matchMedia('(prefers-color-scheme: dark)')

function leerGuardado(): Tema | null {
  try {
    const valor = localStorage.getItem(CLAVE)
    return valor === 'claro' || valor === 'oscuro' ? valor : null
  } catch {
    return null // localStorage bloqueado (modo privado estricto): se sigue al sistema.
  }
}

/** Color de la barra del navegador en el celu (igual a --bg-app de cada tema). */
const COLOR_BARRA: Record<Tema, string> = { claro: '#fafafa', oscuro: '#09090b' }

function aplicar(tema: Tema) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', COLOR_BARRA[tema]))
  document.documentElement.classList.toggle('dark', tema === 'oscuro')
  window.dispatchEvent(new Event(EVENTO))
}

function suscribir(avisar: () => void) {
  // Si el usuario nunca eligió, seguimos en vivo al sistema operativo (ej: modo noche automático del celu).
  const alCambiarSistema = () => {
    if (!leerGuardado()) aplicar(consultaSistema().matches ? 'oscuro' : 'claro')
  }
  // Otra pestaña cambió el tema: lo copiamos.
  const alCambiarStorage = (e: StorageEvent) => {
    if (e.key === CLAVE) aplicar(leerGuardado() ?? (consultaSistema().matches ? 'oscuro' : 'claro'))
  }
  const sistema = consultaSistema()
  sistema.addEventListener('change', alCambiarSistema)
  window.addEventListener('storage', alCambiarStorage)
  window.addEventListener(EVENTO, avisar)
  return () => {
    sistema.removeEventListener('change', alCambiarSistema)
    window.removeEventListener('storage', alCambiarStorage)
    window.removeEventListener(EVENTO, avisar)
  }
}

const temaActual = (): Tema => (document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro')

export function useTema() {
  const tema = useSyncExternalStore(suscribir, temaActual)

  const alternar = useCallback(() => {
    const nuevo: Tema = temaActual() === 'oscuro' ? 'claro' : 'oscuro'
    try {
      localStorage.setItem(CLAVE, nuevo)
    } catch {
      // Sin localStorage el cambio igual se aplica, solo que no se recuerda al recargar.
    }
    aplicar(nuevo)
  }, [])

  return { tema, alternar }
}
