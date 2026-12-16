import type { ReactNode } from 'react'

interface EncabezadoPaginaProps {
  titulo: string
  subtitulo?: string
  /** Botones a la derecha del título (ej: "Nuevo producto"). */
  acciones?: ReactNode
}

/** Título liviano (font-medium, tracking negativo) + metadata en gris: precisión en vez de peso. */
export function EncabezadoPagina({ titulo, subtitulo, acciones }: EncabezadoPaginaProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-medium tracking-[-0.025em] text-texto">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-texto-2 first-letter:uppercase">{subtitulo}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  )
}
