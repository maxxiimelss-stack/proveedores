// Cantidades con decimales y fracciones (1,5 kg / 1/2 cajón). El backend las guarda como decimal(10,2).

/** Máximo que acepta el backend para una cantidad de pedido o de stock. */
export const CANTIDAD_MAX = 100_000

const redondear2 = (n: number) => Math.round(n * 100) / 100

/**
 * Texto del usuario → número con hasta 2 decimales.
 * Acepta "2", "0,5", "0.5", "1/2", "3/4" y mixtos como "1 1/2". Vacío = 0.
 * Devuelve null si no se entiende, si es negativo o si pasa el máximo.
 */
export function parsearCantidad(texto: string): number | null {
  const t = texto.trim().replace(',', '.')
  if (t === '') return 0

  let valor: number | null = null
  const mixto = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(t) // "1 1/2"
  const fraccion = /^(\d+)\s*\/\s*(\d+)$/.exec(t) // "3/4"
  if (/^\d+(\.\d+)?$/.test(t) || /^\.\d+$/.test(t)) valor = Number(t)
  else if (mixto && Number(mixto[3]) > 0) valor = Number(mixto[1]) + Number(mixto[2]) / Number(mixto[3])
  else if (fraccion && Number(fraccion[2]) > 0) valor = Number(fraccion[1]) / Number(fraccion[2])

  if (valor === null || !Number.isFinite(valor)) return null
  valor = redondear2(valor)
  return valor <= CANTIDAD_MAX ? valor : null
}

const numeroEsAr = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

/** 1.5 → "1,5" · 12 → "12" (para mostrar stock y cantidades en pantalla). */
export function formatearCantidad(valor: number): string {
  return numeroEsAr.format(valor)
}

const FRACCIONES: Record<string, string> = { '0.25': '1/4', '0.5': '1/2', '0.75': '3/4' }

/**
 * Para el mensaje de WhatsApp, que tiene que sonar natural:
 * 0.5 → "1/2" · 1.5 → "1 1/2" · 0.75 → "3/4" · 2 → "2" · 1.3 → "1,3".
 */
export function cantidadComoTexto(valor: number): string {
  const entero = Math.floor(valor)
  const resto = String(redondear2(valor - entero))
  const fraccion = FRACCIONES[resto]
  if (!fraccion) return formatearCantidad(valor)
  return entero > 0 ? `${entero} ${fraccion}` : fraccion
}
