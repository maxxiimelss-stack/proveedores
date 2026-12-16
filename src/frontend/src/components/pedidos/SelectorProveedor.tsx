// Elegir proveedor con búsqueda instantánea (en vez de un <select> larguísimo).
// Sin proveedor elegido: buscador + lista filtrada. Con proveedor: tarjeta con su nombre y botón "Cambiar".
import { ChevronRight, Phone, Truck } from 'lucide-react'
import { useState } from 'react'
import type { Proveedor } from '../../types'
import { coincideProveedor, compararTexto } from '../../utils/texto'
import { Boton } from '../ui/Boton'
import { Buscador } from '../ui/Buscador'
import { CLASE_TARJETA } from '../ui/estilos'

interface SelectorProveedorProps {
  proveedores: Proveedor[]
  seleccionado: Proveedor | null
  onElegir: (proveedorId: number | null) => void
}

export function SelectorProveedor({ proveedores, seleccionado, onElegir }: SelectorProveedorProps) {
  const [busqueda, setBusqueda] = useState('')

  if (seleccionado) {
    return (
      <div className={`${CLASE_TARJETA} flex items-center gap-3 px-4 py-3`}>
        <Truck className="size-4 shrink-0 text-marca-400" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-zinc-100">{seleccionado.razonSocial}</p>
          <p className="text-xs text-zinc-500 tabular-nums">+{seleccionado.telefono}</p>
        </div>
        <Boton variante="secundario" onClick={() => onElegir(null)}>
          Cambiar
        </Boton>
      </div>
    )
  }

  const visibles = proveedores
    .filter((p) => coincideProveedor(p, busqueda))
    .sort((a, b) => compararTexto(a.razonSocial, b.razonSocial))

  return (
    <div className="flex flex-col gap-2">
      <Buscador
        valor={busqueda}
        onCambiar={setBusqueda}
        placeholder="Buscar proveedor por nombre o teléfono..."
        etiqueta="Buscar proveedor"
        className="sm:max-w-md"
        autoFocus
      />
      {visibles.length === 0 ? (
        <p className="px-1 py-3 text-sm text-zinc-500">Ningún proveedor coincide con "{busqueda.trim()}".</p>
      ) : (
        <ul className={`${CLASE_TARJETA} max-h-80 divide-y divide-zinc-800/70 overflow-y-auto sm:max-w-md`}>
          {visibles.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onElegir(p.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-800/60 focus-visible:bg-zinc-800/60 focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-zinc-100">{p.razonSocial}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 tabular-nums">
                    <Phone className="size-3" aria-hidden />+{p.telefono}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-zinc-600" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
