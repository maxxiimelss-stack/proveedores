import type { ReactNode } from 'react'

interface CampoProps {
  etiqueta: string
  /** id del input que va adentro: conecta el <label> con el input. */
  htmlFor: string
  error?: string
  ayuda?: string
  children: ReactNode
}

/** Etiqueta + input + mensaje de error o ayuda. El input debe usar aria-describedby={`${htmlFor}-msg`}. */
export function Campo({ etiqueta, htmlFor, error, ayuda, children }: CampoProps) {
  const mensaje = error ?? ayuda
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-zinc-300">
        {etiqueta}
      </label>
      {children}
      {mensaje && (
        <p id={`${htmlFor}-msg`} className={`text-xs ${error ? 'text-red-400' : 'text-zinc-500'}`}>
          {mensaje}
        </p>
      )}
    </div>
  )
}
