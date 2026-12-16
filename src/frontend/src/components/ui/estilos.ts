// Clases de Tailwind compartidas. Están en un .ts aparte (y no dentro de Boton.tsx) porque
// también las usan los <a> que se ven como botones, por ejemplo los links de WhatsApp.
// Todas usan colores SEMÁNTICOS (bg-surface, text-texto...) definidos en index.css:
// el mismo botón se ve bien en modo claro y en modo oscuro sin un solo "dark:".

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'whatsapp' | 'fantasma'

const VARIANTES: Record<VarianteBoton, string> = {
  // Monocromo: blanco hueso sobre carbón en oscuro, carbón sobre blanco en claro.
  primario: 'bg-primario text-sobre-primario hover:bg-primario-hover',
  // Ghost con borde al 10% y hover al 4%: presente pero sin peso.
  secundario: 'border border-texto/10 bg-transparent text-texto hover:border-texto/15 hover:bg-texto/[0.04]',
  // Destructivo: coral apagado, que se "enciende" recién al pasar el mouse.
  peligro: 'border border-peligro/30 bg-peligro/10 text-peligro hover:border-peligro-solido hover:bg-peligro-solido hover:text-white',
  // Verde salvia muy tenue: no compite con el primario.
  whatsapp: 'border border-exito/20 bg-exito/[0.06] text-exito hover:border-exito/35 hover:bg-exito/10',
  fantasma: 'text-texto-2 hover:bg-texto/[0.05] hover:text-texto',
}

/** h-9 (36 px): cómodo de tocar en el celu sin verse pesado en PC. */
export function clasesBoton(variante: VarianteBoton = 'primario', soloIcono = false): string {
  return [
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium',
    'transition-[background-color,border-color,color,opacity] duration-200 ease-out',
    'focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-acento',
    'disabled:pointer-events-none disabled:opacity-40',
    soloIcono ? 'size-9' : 'h-9 px-3.5',
    VARIANTES[variante],
  ].join(' ')
}

/** Inputs sobrios: fondo transparente, borde hair-line y un anillo de foco fino (1 px). */
export const CLASE_INPUT =
  'block h-9 w-full rounded-lg border border-borde-fuerte bg-transparent px-3 text-sm text-texto ' +
  'transition-colors placeholder:text-texto-3 hover:border-texto/25 ' +
  'focus:border-texto/40 focus:ring-1 focus:ring-texto/20 focus:outline-none ' +
  'aria-[invalid=true]:border-peligro/60 aria-[invalid=true]:focus:ring-peligro/30'

/** Contenedor estándar de tarjetas: superficie, borde hair-line y luz superior / sombra mínima. */
export const CLASE_TARJETA = 'rounded-xl border border-borde bg-surface sombra-tarjeta'

/** Checkbox nativo en el color primario (monocromo). */
export const CLASE_CHECKBOX = 'size-4 rounded border-borde-fuerte accent-primario'

/** Badges de estado (Pendiente, Contra boleta, Nota de crédito...): tinte suave + texto del mismo tono. */
export type TonoBadge = 'acento' | 'exito' | 'aviso' | 'peligro' | 'info' | 'neutro'

const TONOS_BADGE: Record<TonoBadge, string> = {
  acento: 'bg-texto/[0.06] text-texto ring-texto/10',
  exito: 'bg-exito/10 text-exito ring-exito/15',
  aviso: 'bg-aviso/10 text-aviso ring-aviso/20',
  peligro: 'bg-peligro/10 text-peligro ring-peligro/20',
  info: 'bg-info/10 text-info ring-info/15',
  neutro: 'bg-texto/[0.04] text-texto-2 ring-texto/10',
}

export function clasesBadge(tono: TonoBadge): string {
  return `inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${TONOS_BADGE[tono]}`
}
