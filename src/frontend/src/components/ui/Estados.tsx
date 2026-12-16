// Componentes para los tres estados que toda pantalla con datos remotos tiene que mostrar.
import { LoaderCircle, RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Boton } from './Boton'

export function EstadoCargando({ texto = 'Cargando...' }: { texto?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2.5 py-12 text-sm text-texto-3">
      <LoaderCircle className="size-4 animate-spin text-acento" aria-hidden />
      {texto}
    </div>
  )
}

interface EstadoErrorProps {
  mensaje: string
  onReintentar?: () => void
}

export function EstadoError({ mensaje, onReintentar }: EstadoErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl border border-peligro/20 bg-peligro/5 px-6 py-8 text-center"
    >
      <span className="grid size-10 place-items-center rounded-full bg-peligro/10">
        <TriangleAlert className="size-5 text-peligro" aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-peligro">{mensaje}</p>
      {onReintentar && (
        <Boton variante="secundario" icono={RefreshCw} onClick={onReintentar}>
          Reintentar
        </Boton>
      )}
    </div>
  )
}

/** Aviso de error compacto, para mostrar dentro de formularios y modales. */
export function AvisoError({ mensaje }: { mensaje: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-peligro/20 bg-peligro/10 px-3 py-2.5 text-sm text-peligro"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-peligro" aria-hidden />
      {mensaje}
    </div>
  )
}

interface EstadoVacioProps {
  icono: LucideIcon
  titulo: string
  descripcion?: string
  /** Botón o link opcional, ej: "Agregar producto". */
  accion?: ReactNode
}

export function EstadoVacio({ icono: Icono, titulo, descripcion, accion }: EstadoVacioProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-borde bg-surface/40 px-6 py-12 text-center">
      <span className="mb-1 grid size-11 place-items-center rounded-xl border border-borde bg-surface shadow-sm shadow-sombra">
        <Icono className="size-5 text-texto-2" aria-hidden />
      </span>
      <p className="font-medium text-texto">{titulo}</p>
      {descripcion && <p className="max-w-sm text-sm text-texto-3">{descripcion}</p>}
      {accion && <div className="mt-3">{accion}</div>}
    </div>
  )
}
