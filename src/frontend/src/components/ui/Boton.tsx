import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { clasesBoton, type VarianteBoton } from './estilos'

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton
  icono?: LucideIcon
  /** Muestra un spinner y deshabilita el botón: evita el doble envío. */
  cargando?: boolean
}

/** Botón con variantes. Si no tiene texto (solo ícono), acordate de pasarle `aria-label`. */
export function Boton({
  variante = 'primario',
  icono: Icono,
  cargando = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...resto
}: BotonProps) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`${clasesBoton(variante, !children)} ${className}`}
      {...resto}
    >
      {cargando ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        Icono && <Icono className="size-4" aria-hidden />
      )}
      {children}
    </button>
  )
}
