// Costo REAL a partir del precio del remito. Es la MISMA fórmula que CalculadoraCosto.CostoReal en el backend;
// acá se usa solo para la vista previa en vivo: el valor que se guarda lo calcula siempre el backend.
//   CostoReal = PrecioPapel × (1 + IVA / 100) × (1 − Descuento / 100), redondeado a 2 decimales.

/**
 * Redondeo a 2 decimales "comercial" (0,005 → 0,01), igual que MidpointRounding.AwayFromZero en C#.
 * toPrecision(12) limpia el ruido de punto flotante (1.005 * 100 = 100.49999999999999 en JS).
 */
export const redondearMoneda = (valor: number) => Math.round(Number((valor * 100).toPrecision(12))) / 100

export function costoReal(precioPapel: number, ivaPorcentaje: number, descuentoPorcentaje: number): number {
  return redondearMoneda(precioPapel * (1 + ivaPorcentaje / 100) * (1 - descuentoPorcentaje / 100))
}

/** Precio con hasta 2 decimales; acepta coma. Vacío o inválido = null. */
export function parsearPrecio(valor: string): number | null {
  const t = valor.trim().replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null
}

/** Porcentaje de 0 a 100 con hasta 2 decimales; acepta coma. Vacío = 0. Inválido = null. */
export function parsearPorcentaje(valor: string): number | null {
  const t = valor.trim().replace(',', '.')
  if (t === '') return 0
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  const n = Number(t)
  return n <= 100 ? n : null
}
