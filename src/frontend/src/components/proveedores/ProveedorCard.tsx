import { MessageCircle, Pencil, Phone, Receipt, Trash2, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import type { Proveedor } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { crearLinkWhatsApp } from '../../utils/whatsapp'
import { Boton } from '../ui/Boton'
import { clasesBadge, clasesBoton } from '../ui/estilos'

interface ProveedorCardProps {
  proveedor: Proveedor
  onEditar: () => void
  onEliminar: () => void
}

export function ProveedorCard({ proveedor, onEditar, onEliminar }: ProveedorCardProps) {
  return (
    <li className="flex flex-col gap-4 rounded-xl border border-borde bg-surface shadow-sm shadow-sombra p-4 transition-colors hover:border-borde-fuerte">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-texto">{proveedor.razonSocial}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-texto-3 tabular-nums">
            <Phone className="size-3.5" aria-hidden />
            {/* Los proveedores creados por la importación de Excel llegan sin teléfono. */}
            {proveedor.telefono ? `+${proveedor.telefono}` : <span className="italic">Sin teléfono</span>}
          </p>
        </div>
        {/* Condiciones comerciales: se precargan al recibir mercadería. */}
        {(proveedor.esContraBoleta || proveedor.descuentoHabitual > 0 || proveedor.preciosSinIva) && (
          <div className="flex shrink-0 flex-col items-end gap-1">
            {proveedor.esContraBoleta && (
              <span className={clasesBadge('neutro')}>
                <Receipt className="size-3" aria-hidden />
                Contra boleta
              </span>
            )}
            {proveedor.descuentoHabitual > 0 && (
              <span className={clasesBadge('neutro')}>Desc. {formatearCantidad(proveedor.descuentoHabitual)}%</span>
            )}
            {proveedor.preciosSinIva && <span className={clasesBadge('neutro')}>Precios sin IVA</span>}
          </div>
        )}
      </div>

      {/* Métricas del mes corriente, calculadas por el backend */}
      <dl className="grid grid-cols-2 divide-x divide-borde rounded-lg border border-borde bg-app/60">
        <div className="px-3 py-2.5">
          <dt className="text-xs text-texto-3">Pedidos del mes</dt>
          <dd className="mt-0.5 text-lg font-semibold tracking-tight text-texto tabular-nums">{proveedor.pedidosMes}</dd>
        </div>
        <div className="min-w-0 px-3 py-2.5">
          <dt className="text-xs text-texto-3">Monto del mes</dt>
          <dd className="mt-0.5 truncate text-lg font-semibold tracking-tight text-texto tabular-nums">{formatearMoneda(proveedor.montoMes)}</dd>
        </div>
      </dl>

      {/* Fila propia (y no junto a WhatsApp) para que en el celu no se apriete la fila de acciones. */}
      <Link to={`/proveedores/${proveedor.id}/cuenta-corriente`} className={`${clasesBoton('secundario')} w-full`}>
        <Wallet className="size-4" aria-hidden />
        Ver cuenta corriente
      </Link>

      <div className="flex items-center gap-1">
        {proveedor.telefono ? (
          <a
            href={crearLinkWhatsApp(proveedor.telefono)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${clasesBoton('whatsapp')} flex-1 sm:flex-none`}
          >
            <MessageCircle className="size-4" aria-hidden />
            WhatsApp
          </a>
        ) : (
          // Sin teléfono no hay a quién escribirle: el botón lleva directo a cargarlo.
          <Boton variante="secundario" icono={Phone} onClick={onEditar} className="flex-1 sm:flex-none">
            Cargar teléfono
          </Boton>
        )}
        <div className="ml-auto flex gap-1">
          <Boton variante="fantasma" icono={Pencil} aria-label={`Editar ${proveedor.razonSocial}`} onClick={onEditar} />
          <Boton variante="fantasma" icono={Trash2} aria-label={`Dar de baja ${proveedor.razonSocial}`} onClick={onEliminar} />
        </div>
      </div>
    </li>
  )
}
