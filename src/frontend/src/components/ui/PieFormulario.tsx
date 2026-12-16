import type { ReactNode } from 'react'

/**
 * Pie de los formularios que viven en un panel lateral: Cancelar + acción principal.
 * sticky bottom-0 = si el formulario es largo y scrollea, los botones quedan siempre a la vista;
 * mt-auto = si es corto, se van igual al fondo del panel. -mx-6 compensa el padding del panel.
 */
export function PieFormulario({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-6 mt-auto flex flex-col-reverse gap-2 border-t border-borde bg-surface px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
      {children}
    </div>
  )
}
