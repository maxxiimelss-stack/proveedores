import { Boxes } from 'lucide-react'

/** Isotipo monocromo: cuadro claro con ícono oscuro en modo oscuro, invertido en claro (igual que el favicon). */
export function Isotipo() {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primario text-sobre-primario">
      <Boxes className="size-4" strokeWidth={2} aria-hidden />
    </span>
  )
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <Isotipo />
      <span className="text-[15px] font-medium tracking-[-0.02em] text-texto">Control de Stock</span>
    </div>
  )
}
