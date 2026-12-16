/**
 * Para búsquedas: "Azúcar" y "azucar" tienen que coincidir. Saca tildes y pasa a minúsculas.
 * normalize('NFD') separa cada letra de su tilde ("á" → "a" + "´") y el regex borra esas tildes sueltas
 * (rango Unicode U+0300–U+036F: "combining diacritical marks").
 */
export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** ¿`texto` contiene lo buscado, sin importar mayúsculas ni tildes? Búsqueda vacía = todo coincide. */
export const coincide = (texto: string, busqueda: string) => normalizarTexto(texto).includes(normalizarTexto(busqueda))

/** Comparador para ordenar alfabéticamente en español. */
export const compararTexto = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' })

/**
 * Búsqueda de proveedor por razón social (sin tildes) o por teléfono.
 * Para el teléfono se comparan solo los dígitos: "11 4567" encuentra "5491145671234".
 */
export function coincideProveedor(proveedor: { razonSocial: string; telefono: string }, busqueda: string): boolean {
  if (coincide(proveedor.razonSocial, busqueda)) return true
  const digitos = busqueda.replace(/\D/g, '')
  return digitos.length > 0 && proveedor.telefono.includes(digitos)
}
