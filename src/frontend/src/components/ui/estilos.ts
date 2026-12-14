// Clases de Tailwind compartidas. Están en un .ts aparte (y no dentro de Boton.tsx) porque
// también las usan los <a> que se ven como botones, por ejemplo los links de WhatsApp.

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'whatsapp' | 'fantasma'

const VARIANTES: Record<VarianteBoton, string> = {
  // Texto oscuro sobre naranja: mucho mejor contraste que blanco sobre naranja.
  primario: 'bg-marca-500 text-zinc-950 hover:bg-marca-400',
  secundario: 'border border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800',
  peligro: 'bg-red-600 text-white hover:bg-red-500',
  // Verde sobrio: tono bajo con borde, no un verde saturado que compita con el naranja.
  whatsapp: 'border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 hover:border-emerald-500/40 hover:bg-emerald-500/15',
  fantasma: 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100',
}

/** Los botones miden 36–40 px de alto para que sean cómodos de tocar en el celu. */
export function clasesBoton(variante: VarianteBoton = 'primario', soloIcono = false): string {
  return [
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium',
    'transition-colors duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-500',
    'disabled:pointer-events-none disabled:opacity-40',
    soloIcono ? 'size-9' : 'h-9 px-3.5',
    VARIANTES[variante],
  ].join(' ')
}

export const CLASE_INPUT =
  'block h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 ' +
  'transition-colors placeholder:text-zinc-500 hover:border-zinc-700 ' +
  'focus:border-marca-500 focus:ring-2 focus:ring-marca-500/20 focus:outline-none ' +
  'aria-[invalid=true]:border-red-500/70 aria-[invalid=true]:focus:ring-red-500/20'

/** Contenedor estándar de tarjetas: fondo zinc-900, borde fino y sin sombras. */
export const CLASE_TARJETA = 'rounded-xl border border-zinc-800 bg-zinc-900'

/** Checkbox nativo con el acento de la marca. */
export const CLASE_CHECKBOX = 'size-4 rounded border-zinc-700 accent-marca-500'
