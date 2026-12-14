// El backend guarda las fechas en UTC, pero SQL Server no conserva el "Kind" del DateTime:
// al leerlas, .NET las serializa SIN zona horaria, ej: "2026-12-14T18:30:00".
// JavaScript interpreta un string así como hora LOCAL, lo que correría la hora 3 h en Argentina.
// Por eso, si el string no trae zona (Z o ±hh:mm), le agregamos "Z" para marcarlo como UTC.

const TIENE_ZONA = /(Z|[+-]\d{2}:?\d{2})$/i

export function asegurarUtc(fechaIso: string): string {
  return TIENE_ZONA.test(fechaIso) ? fechaIso : `${fechaIso}Z`
}

const dosDigitos = (n: number) => String(n).padStart(2, '0')

/**
 * ISO UTC → valor para <input type="datetime-local"> en hora LOCAL: "2026-12-14T11:26".
 * (El input no entiende zonas horarias: siempre muestra y devuelve hora local.)
 */
export function aInputFechaHora(fechaIso: string): string {
  const d = new Date(fechaIso)
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}T${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`
}

/** Valor de <input type="datetime-local"> (hora local) → ISO en UTC para mandarle a la API. */
export function desdeInputFechaHora(valor: string): string {
  // new Date('2026-12-14T11:26') interpreta el string como hora local; toISOString() la pasa a UTC.
  return new Date(valor).toISOString()
}

/** Clave del día LOCAL ("2026-12-14"), para agrupar pedidos por día. */
export function claveDia(fechaIso: string): string {
  return aInputFechaHora(fechaIso).slice(0, 10)
}
