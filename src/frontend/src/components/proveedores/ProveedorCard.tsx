import { MessageCircle, Pencil, Phone, Receipt, Trash2, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import type { Proveedor } from '../../types'
import { formatearMoneda } from '../../utils/formato'
import { crearLinkWhatsApp } from '../../utils/whatsapp'
import { Boton } from '../ui/Boton'
import { clasesBoton } from '../ui/estilos'

interface ProveedorCardProps {
  proveedor: Proveedor
  onEditar: () => void
  onEliminar: () => void
}

export function ProveedorCard({ proveedor, onEditar, onEliminar }: ProveedorCardProps) {
  return (
    <li className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition-colors hover:border-zinc-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-zinc-100">{proveedor.razonSocial}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-zinc-500 tabular-nums">
            <Phone className="size-3.5" aria-hidden />+{proveedor.telefono}
          </p>
        </div>
        {proveedor.esContraBoleta && (
          <span className="flex shrink-0 items-center gap-1 rounded-md bg-marca-500/10 px-2 py-0.5 text-xs font-medium text-marca-400 ring-1 ring-marca-500/20 ring-inset">
            <Receipt className="size-3" aria-hidden />
            Contra boleta
          </span>
        )}
      </div>

      {/* Métricas del mes corriente, calculadas por el backend */}
      <dl className="grid grid-cols-2 divide-x divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950/60">
        <div className="px-3 py-2.5">
          <dt className="text-xs text-zinc-500">Pedidos del mes</dt>
          <dd className="mt-0.5 text-lg font-semibold tracking-tight text-zinc-50 tabular-nums">{proveedor.pedidosMes}</dd>
        </div>
        <div className="min-w-0 px-3 py-2.5">
          <dt className="text-xs text-zinc-500">Monto del mes</dt>
          <dd className="mt-0.5 truncate text-lg font-semibold tracking-tight text-zinc-50 tabular-nums">{formatearMoneda(proveedor.montoMes)}</dd>
        </div>
      </dl>

      {/* Fila propia (y no junto a WhatsApp) para que en el celu no se apriete la fila de acciones. */}
      <Link to={`/proveedores/${proveedor.id}/cuenta-corriente`} className={`${clasesBoton('secundario')} w-full`}>
        <Wallet className="size-4" aria-hidden />
        Ver cuenta corriente
      </Link>

      <div className="flex items-center gap-1">
        <a
          href={crearLinkWhatsApp(proveedor.telefono)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${clasesBoton('whatsapp')} flex-1 sm:flex-none`}
        >
          <MessageCircle className="size-4" aria-hidden />
          WhatsApp
        </a>
        <div className="ml-auto flex gap-1">
          <Boton variante="fantasma" icono={Pencil} aria-label={`Editar ${proveedor.razonSocial}`} onClick={onEditar} />
          <Boton variante="fantasma" icono={Trash2} aria-label={`Dar de baja ${proveedor.razonSocial}`} onClick={onEliminar} />
        </div>
      </div>
    </li>
  )
}
