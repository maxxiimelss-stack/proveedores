// Clases de Tailwind compartidas. Están en un .ts aparte (y no dentro de Boton.tsx) porque
// también las usan los <a> que se ven como botones, por ejemplo los links de WhatsApp.
// Todas usan colores SEMÁNTICOS (bg-surface, text-texto, bg-acento...) definidos en index.css:
// el mismo botón se ve bien en modo claro y en modo oscuro sin un solo "dark:".

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'whatsapp' | 'fantasma'

const VARIANTES: Record<VarianteBoton, string> = {
  // Monocromo: carbón en claro, blanco hueso en oscuro. El acento terracota queda para detalles (logo, menú activo, foco).
  primario: 'bg-primario text-sobre-primario shadow-sm shadow-sombra hover:bg-primario-hover',
  secundario: 'border border-borde bg-surface text-texto shadow-sm shadow-sombra hover:border-borde-fuerte hover:bg-elevated',
  peligro: 'bg-peligro-solido text-white hover:brightness-110',
  // Verde salvia con borde: tono bajo, no compite con el acento.
  whatsapp: 'border border-exito/25 bg-exito/10 text-exito hover:border-exito/40 hover:bg-exito/15',
  fantasma: 'text-texto-2 hover:bg-elevated hover:text-texto',
}

/** Los botones miden 36–40 px de alto para que sean cómodos de tocar en el celu. */
export function clasesBoton(variante: VarianteBoton = 'primario', soloIcono = false): string {
  return [
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium',
    'transition-colors duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento',
    'disabled:pointer-events-none disabled:opacity-40',
    soloIcono ? 'size-9' : 'h-9 px-3.5',
    VARIANTES[variante],
  ].join(' ')
}

export const CLASE_INPUT =
  'block h-10 w-full rounded-lg border border-borde bg-surface px-3 text-sm text-texto ' +
  'transition-colors placeholder:text-texto-3 hover:border-borde-fuerte ' +
  'focus:border-acento focus:ring-2 focus:ring-acento/20 focus:outline-none ' +
  'aria-[invalid=true]:border-peligro/70 aria-[invalid=true]:focus:ring-peligro/20'

/** Contenedor estándar de tarjetas: superficie, borde fino y una sombra apenas perceptible (solo se nota en claro). */
export const CLASE_TARJETA = 'rounded-xl border border-borde bg-surface shadow-sm shadow-sombra'

/** Checkbox nativo en el color primario (monocromo). */
export const CLASE_CHECKBOX = 'size-4 rounded border-borde-fuerte accent-primario'

/** Badges de estado (Pendiente, Contra boleta, Nota de crédito...): tinte suave + texto del mismo tono. */
export type TonoBadge = 'acento' | 'exito' | 'aviso' | 'peligro' | 'info' | 'neutro'

const TONOS_BADGE: Record<TonoBadge, string> = {
  acento: 'bg-acento-suave text-acento-texto ring-acento/20',
  exito: 'bg-exito/10 text-exito ring-exito/20',
  aviso: 'bg-aviso/10 text-aviso ring-aviso/25',
  peligro: 'bg-peligro/10 text-peligro ring-peligro/20',
  info: 'bg-info/10 text-info ring-info/20',
  neutro: 'bg-elevated text-texto-2 ring-borde',
}

export function clasesBadge(tono: TonoBadge): string {
  return `inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${TONOS_BADGE[tono]}`
}
