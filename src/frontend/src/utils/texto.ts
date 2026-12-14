/** Para búsquedas: "Azúcar" y "azucar" tienen que coincidir. Saca tildes y pasa a minúsculas. */
export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

/** Comparador para ordenar alfabéticamente en español. */
export const compararTexto = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' })
