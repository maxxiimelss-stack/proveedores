// Selector rápido de unidad para un renglón del pedido: kg, L, unidad, atado... "—" (sin unidad) u "Otra…" (texto libre).
import { useState } from 'react'
import { UNIDAD_MAX } from '../../types'
import { UNIDADES_COMUNES } from '../../utils/unidades'
import { CLASE_INPUT } from '../ui/estilos'

interface SelectorUnidadProps {
  /** "" = sin unidad. */
  valor: string
  onCambiar: (unidad: string) => void
  /** Unidad propia del producto: si no está entre las comunes (ej: "maple"), se agrega como opción. */
  unidadProducto: string | null
  etiqueta: string
}

const OTRA = '__otra__'

export function SelectorUnidad({ valor, onCambiar, unidadProducto, etiqueta }: SelectorUnidadProps) {
  const opciones: string[] = [...UNIDADES_COMUNES]
  if (unidadProducto && !opciones.includes(unidadProducto)) opciones.unshift(unidadProducto)

  // "Otra…": se muestra un input para escribirla. Arranca así si el valor no es ninguna opción conocida.
  const [escribiendo, setEscribiendo] = useState(valor !== '' && !opciones.includes(valor))

  if (escribiendo) {
    return (
      <input
        aria-label={etiqueta}
        className={`${CLASE_INPUT} w-28`}
        value={valor}
        maxLength={UNIDAD_MAX}
        placeholder="Ej: maple"
        autoFocus
        onChange={(e) => onCambiar(e.target.value)}
        // Si la deja vacía y sale del campo, vuelve al selector ("—").
        onBlur={() => !valor.trim() && setEscribiendo(false)}
      />
    )
  }

  return (
    <select
      aria-label={etiqueta}
      className={`${CLASE_INPUT} w-28`}
      value={valor}
      onChange={(e) => {
        if (e.target.value === OTRA) {
          setEscribiendo(true)
          onCambiar('')
        } else {
          onCambiar(e.target.value)
        }
      }}
    >
      {opciones.map((u) => (
        <option key={u} value={u}>
          {u}
        </option>
      ))}
      <option value="">—</option>
      <option value={OTRA}>Otra…</option>
    </select>
  )
}
