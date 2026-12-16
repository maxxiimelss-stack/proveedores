import type { ReactNode } from 'react'

interface EncabezadoPaginaProps {
  titulo: string
  subtitulo?: string
  /** Botones a la derecha del título (ej: "Nuevo producto"). */
  acciones?: ReactNode
}

export function EncabezadoPagina({ titulo, subtitulo, acciones }: EncabezadoPaginaProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-texto sm:text-[28px]">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-texto-2 first-letter:uppercase">{subtitulo}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  )
}
