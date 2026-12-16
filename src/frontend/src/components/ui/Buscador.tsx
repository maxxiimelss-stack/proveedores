// Input de búsqueda con lupa y botón para limpiar. El filtrado lo hace quien lo usa (con `coincide` de utils/texto).
import { Search, X } from 'lucide-react'
import { CLASE_INPUT } from './estilos'

interface BuscadorProps {
  valor: string
  onCambiar: (valor: string) => void
  placeholder: string
  /** Texto para lectores de pantalla (el placeholder no cuenta como etiqueta). */
  etiqueta: string
  className?: string
  autoFocus?: boolean
}

export function Buscador({ valor, onCambiar, placeholder, etiqueta, className = '', autoFocus }: BuscadorProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
      <input
        type="search"
        aria-label={etiqueta}
        className={`${CLASE_INPUT} pr-9 pl-9`}
        placeholder={placeholder}
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        autoComplete="off"
        autoFocus={autoFocus}
      />
      {valor && (
        <button
          type="button"
          onClick={() => onCambiar('')}
          aria-label="Limpiar búsqueda"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-500 transition-colors hover:text-zinc-200"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}
