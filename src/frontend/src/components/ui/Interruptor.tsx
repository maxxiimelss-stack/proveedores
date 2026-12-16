import { useId } from 'react'

interface InterruptorProps {
  etiqueta: string
  descripcion?: string
  activo: boolean
  onCambiar: (activo: boolean) => void
}

/**
 * Switch minimalista (role="switch"): texto a la izquierda, interruptor a la derecha.
 * Es un <button>, así que funciona con click, Enter y Espacio, y el lector de pantalla anuncia "activado".
 */
export function Interruptor({ etiqueta, descripcion, activo, onCambiar }: InterruptorProps) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm text-texto">{etiqueta}</span>
        {descripcion && <span className="mt-0.5 block text-xs leading-relaxed text-texto-3">{descripcion}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={activo}
        onClick={() => onCambiar(!activo)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-acento ${
          activo ? 'bg-primario' : 'bg-texto/15'
        }`}
      >
        <span
          aria-hidden
          className={`size-4 rounded-full shadow-sm transition-transform duration-200 ease-out ${
            activo ? 'translate-x-[18px] bg-sobre-primario' : 'translate-x-0.5 bg-texto-2'
          }`}
        />
      </button>
    </div>
  )
}
