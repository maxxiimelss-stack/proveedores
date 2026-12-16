// Unidades de medida para pedir y contar stock. Misma regla de equivalencia que Utilidades/Unidades.cs.

/** Opciones rápidas del selector. "" = "—" (sin unidad: se pide por número suelto). */
export const UNIDADES_COMUNES = ['kg', 'L', 'unidad', 'atado', 'bolsa', 'cajón', 'caja', 'pack'] as const

/** Recorta espacios; vacío o "—" pasa a null. */
export function limpiarUnidad(unidad: string | null | undefined): string | null {
  const limpia = unidad?.trim()
  return !limpia || limpia === '—' ? null : limpia
}

const normalizar = (unidad: string | null | undefined) => {
  const limpia = limpiarUnidad(unidad)?.toLowerCase() ?? ''
  return ['unidad', 'unidades', 'u'].includes(limpia) ? '' : limpia
}

/**
 * ¿Miden lo mismo? "sin unidad" = "unidad" (productos por número suelto), sin distinguir mayúsculas.
 * Si NO son equivalentes, cantidad × costo del producto no es un estimado honesto (ej: 2 cajas × $/kg).
 */
export const sonEquivalentes = (a: string | null | undefined, b: string | null | undefined) => normalizar(a) === normalizar(b)

/** Plurales de las unidades comunes. Las abreviaturas (kg, L, g...) no cambian. */
const PLURALES: Record<string, string> = {
  unidad: 'unidades',
  atado: 'atados',
  bolsa: 'bolsas',
  cajón: 'cajones',
  cajon: 'cajones',
  caja: 'cajas',
  pack: 'packs',
}

/**
 * "caja" + 4 → "cajas" · "kg" + 2 → "kg" · cualquier cantidad ≤ 1 (incluso 1/2) → singular.
 * Para unidades escritas a mano: abreviaturas (≤ 3 letras o con punto) quedan igual;
 * "-ón" → "-ones"; vocal → +s; consonante → +es.
 */
export function pluralizarUnidad(unidad: string, cantidad: number): string {
  if (cantidad <= 1) return unidad
  const minuscula = unidad.toLowerCase()
  if (PLURALES[minuscula]) return PLURALES[minuscula]
  if (unidad.length <= 3 || unidad.endsWith('.')) return unidad
  if (minuscula.endsWith('ón')) return `${unidad.slice(0, -2)}ones`
  if (/[aeiouáéíóú]$/.test(minuscula) || minuscula.endsWith('k')) return `${unidad}s`
  return `${unidad}es`
}
