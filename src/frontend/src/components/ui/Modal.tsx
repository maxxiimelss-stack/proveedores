// Ventana modal basada en el <dialog> nativo del navegador: ya trae foco atrapado,
// cierre con Escape y fondo oscuro (::backdrop), sin librerías. Dos variantes:
// - "centro": confirmaciones rápidas e importador. En el celu sube desde abajo; desde `sm:` queda centrada.
// - "panel": slide-over que entra desde el borde derecho, para formularios de alta/edición.
//   Encabezado fijo, cuerpo scrolleable y el pie (<PieFormulario>) pegado abajo.
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Boton } from './Boton'

interface ModalProps {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  /** Solo para "centro": ancho máximo desde `sm:`. "lg" para formularios con tablas (recepción). */
  ancho?: AnchoModal
  variante?: 'centro' | 'panel'
  children: ReactNode
}

type AnchoModal = 'md' | 'lg'

// Clases completas (no armadas con template) para que Tailwind las encuentre al escanear el código.
const ANCHOS: Record<AnchoModal, string> = { md: 'sm:max-w-md', lg: 'sm:max-w-2xl' }

const VELO = 'backdrop:bg-black/60 backdrop:backdrop-blur-[2px]'

const CLASES_DIALOG = {
  centro:
    `m-0 mt-auto w-full max-w-none rounded-t-2xl border border-b-0 border-borde bg-surface p-0 text-texto shadow-2xl shadow-sombra ${VELO} ` +
    'transition-[opacity,translate] duration-200 ease-out starting:open:translate-y-2 starting:open:opacity-0 ' +
    'sm:m-auto sm:rounded-xl sm:border-b',
  // inset-x-0 (del navegador) + ml-auto/mr-0 = pegado a la derecha. h-dvh: alto completo también en el celu.
  // starting:open = el estado "de partida" al abrir (@starting-style): entra deslizándose desde la derecha.
  panel:
    `my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-md border-l border-borde bg-surface p-0 text-texto shadow-2xl shadow-sombra ${VELO} ` +
    'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] starting:open:translate-x-full',
}

export function Modal({ abierto, titulo, onCerrar, ancho = 'md', variante = 'centro', children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  // Sincroniza el prop `abierto` (estado de React) con el dialog del navegador (sistema externo).
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (abierto && !dialog.open) dialog.showModal()
    if (!abierto && dialog.open) dialog.close()
  }, [abierto])

  const encabezado = (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-borde px-6 py-4">
      <h2 id={idTitulo} className="text-[15px] font-medium tracking-[-0.01em] text-texto">
        {titulo}
      </h2>
      <Boton variante="fantasma" icono={X} aria-label="Cerrar" onClick={onCerrar} className="-mr-2" />
    </div>
  )

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={onCerrar}
      // Click en el fondo oscuro: el target es el propio <dialog>, no su contenido.
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      className={variante === 'panel' ? CLASES_DIALOG.panel : `${CLASES_DIALOG.centro} ${ANCHOS[ancho]}`}
    >
      {/* El contenido se monta solo cuando está abierto: así cada apertura arranca con el formulario limpio. */}
      {abierto &&
        (variante === 'panel' ? (
          <div className="flex h-full flex-col">
            {encabezado}
            {/* El <form> de adentro ocupa todo el alto: así su <PieFormulario> (mt-auto) queda abajo de todo. */}
            <div className="flex flex-1 flex-col overflow-y-auto px-6 pt-6 [&>form]:flex-1">{children}</div>
          </div>
        ) : (
          <div className="max-h-[85dvh] overflow-y-auto">
            {encabezado}
            <div className="p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6">{children}</div>
          </div>
        ))}
    </dialog>
  )
}
