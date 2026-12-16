// Formateadores reutilizables. Intl es el equivalente a CultureInfo("es-AR") + ToString("C") en .NET.

const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })

/** 45500.5 → "$ 45.500,50" */
export function formatearMoneda(valor: number): string {
  return moneda.format(valor)
}

const mesAnio = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' })

/** Fecha → "diciembre de 2026" */
export function formatearMesAnio(fecha: Date = new Date()): string {
  return mesAnio.format(fecha)
}

const fechaLarga = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })

/** Fecha → "lunes, 14 de diciembre" */
export function formatearFechaLarga(fecha: Date = new Date()): string {
  return fechaLarga.format(fecha)
}

const diaCompleto = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** ISO → "lunes, 14 de diciembre de 2026" (en la zona horaria del navegador). */
export function formatearDia(fechaIso: string): string {
  return diaCompleto.format(new Date(fechaIso))
}

const hora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** ISO → "11:26" (hora local). */
export function formatearHora(fechaIso: string): string {
  return hora.format(new Date(fechaIso))
}

const fechaCorta = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** ISO → "14/12/2026" (en la zona horaria del navegador). */
export function formatearFechaCorta(fechaIso: string): string {
  return fechaCorta.format(new Date(fechaIso))
}
