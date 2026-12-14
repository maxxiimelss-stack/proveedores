// Implementación de los toasts: guarda la lista de avisos y los dibuja abajo
// (arriba de la barra de pestañas en el celu, abajo a la derecha en PC). Se cierran solos.
import { CircleCheck, CircleX, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastApi } from './toastContext'

type TipoToast = 'exito' | 'error'

interface Toast {
  id: number
  tipo: TipoToast
  mensaje: string
}

const DURACION_MS: Record<TipoToast, number> = { exito: 3500, error: 6000 }
const MAXIMO_VISIBLES = 3

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const siguienteId = useRef(0)

  const cerrar = useCallback((id: number) => {
    setToasts((actuales) => actuales.filter((t) => t.id !== id))
  }, [])

  const mostrar = useCallback(
    (tipo: TipoToast, mensaje: string) => {
      const id = ++siguienteId.current
      setToasts((actuales) => [...actuales.slice(-(MAXIMO_VISIBLES - 1)), { id, tipo, mensaje }])
      setTimeout(() => cerrar(id), DURACION_MS[tipo])
    },
    [cerrar],
  )

  // useMemo: el objeto se crea una sola vez, así los componentes que lo usan no se re-renderizan de más.
  const api = useMemo<ToastApi>(
    () => ({ exito: (m) => mostrar('exito', m), error: (m) => mostrar('error', m) }),
    [mostrar],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
      >
        {toasts.map((toast) => {
          const Icono = toast.tipo === 'exito' ? CircleCheck : CircleX
          return (
            <div
              key={toast.id}
              role={toast.tipo === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-zinc-900 px-4 py-3 text-sm text-zinc-100 shadow-xl shadow-black/40 ${
                toast.tipo === 'exito' ? 'border-zinc-800' : 'border-red-500/30'
              }`}
            >
              <Icono
                className={`mt-0.5 size-4 shrink-0 ${toast.tipo === 'exito' ? 'text-emerald-400' : 'text-red-400'}`}
                aria-hidden
              />
              <p className="flex-1">{toast.mensaje}</p>
              <button
                type="button"
                onClick={() => cerrar(toast.id)}
                aria-label="Cerrar aviso"
                className="-mr-1 rounded p-0.5 text-zinc-500 transition-colors hover:text-zinc-200"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
