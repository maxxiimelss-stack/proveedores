// Ventana modal basada en el <dialog> nativo del navegador: ya trae foco atrapado,
// cierre con Escape y fondo oscuro (::backdrop), sin librerías.
// En el celu se ve como una hoja que sube desde abajo; desde `sm:` queda centrada.
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Boton } from './Boton'

interface ModalProps {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  children: ReactNode
}

export function Modal({ abierto, titulo, onCerrar, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  // Sincroniza el prop `abierto` (estado de React) con el dialog del navegador (sistema externo).
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (abierto && !dialog.open) dialog.showModal()
    if (!abierto && dialog.open) dialog.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={onCerrar}
      // Click en el fondo oscuro: el target es el propio <dialog>, no su contenido.
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      className="m-0 mt-auto w-full max-w-none rounded-t-2xl border border-b-0 border-zinc-800 bg-zinc-900 p-0 text-zinc-100 shadow-2xl shadow-black/50 backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md sm:rounded-xl sm:border-b"
    >
      {/* El contenido se monta solo cuando está abierto: así cada apertura arranca con el formulario limpio. */}
      {abierto && (
        <div className="max-h-[85dvh] overflow-y-auto">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-5 py-3.5">
            <h2 id={idTitulo} className="text-[15px] font-semibold text-zinc-100">
              {titulo}
            </h2>
            <Boton variante="fantasma" icono={X} aria-label="Cerrar" onClick={onCerrar} className="-mr-2" />
          </div>
          <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5">{children}</div>
        </div>
      )}
    </dialog>
  )
}
