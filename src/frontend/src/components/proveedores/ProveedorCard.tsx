import { ArrowRight, MessageCircle, Pencil, Plus, Receipt, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Proveedor } from '../../types'
import { formatearCantidad } from '../../utils/cantidades'
import { formatearMoneda } from '../../utils/formato'
import { crearLinkWhatsApp } from '../../utils/whatsapp'
import { CLASE_TARJETA, clasesBadge, clasesBoton } from '../ui/estilos'

interface ProveedorCardProps {
  proveedor: Proveedor
  onEditar: () => void
  onEliminar: () => void
}

const BOTON_ICONO =
  'grid size-8 place-items-center rounded-md text-texto-3 transition-colors hover:bg-texto/[0.06] ' +
  'focus-visible:outline-1 focus-visible:outline-acento'

export function ProveedorCard({ proveedor, onEditar, onEliminar }: ProveedorCardProps) {
  const condiciones = proveedor.esContraBoleta || proveedor.descuentoHabitual > 0 || proveedor.preciosSinIva

  return (
    <li className={`${CLASE_TARJETA} group flex flex-col transition-colors hover:border-borde-fuerte`}>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="min-w-0">
          <p className="leading-snug font-medium text-pretty text-texto">{proveedor.razonSocial}</p>
          <p className="mt-1 text-[13px] text-texto-3">
            {proveedor.telefono ? (
              <span className="cifra text-xs">+{proveedor.telefono}</span>
            ) : (
              // Los proveedores creados por la importación de Excel llegan sin teléfono: link sutil para cargarlo.
              <button
                type="button"
                onClick={onEditar}
                className="inline-flex items-center gap-1 text-texto-2 underline-offset-4 transition-colors hover:text-texto hover:underline"
              >
                <Plus className="size-3" aria-hidden />
                Agregar teléfono
              </button>
            )}
          </p>
        </div>

        {/* Condiciones comerciales: se precargan al recibir mercadería. */}
        {condiciones && (
          <div className="flex flex-wrap gap-1.5">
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

        {/* Métricas del mes: una fila liviana separada por una hair-line, sin cajas. */}
        <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-borde pt-4">
          <div>
            <dt className="etiqueta">Pedidos</dt>
            <dd className="cifra mt-1 text-base text-texto">{proveedor.pedidosMes}</dd>
          </div>
          <div className="min-w-0">
            <dt className="etiqueta">Monto del mes</dt>
            <dd className="cifra mt-1 truncate text-base text-texto">{formatearMoneda(proveedor.montoMes)}</dd>
          </div>
        </dl>
      </div>

      {/* Pie discreto: cuenta corriente a la izquierda, acciones atenuadas a la derecha. */}
      <div className="flex items-center gap-1 border-t border-borde px-3 py-2">
        <Link
          to={`/proveedores/${proveedor.id}/cuenta-corriente`}
          className={`${clasesBoton('fantasma')} group/cc h-8 px-2.5 text-[13px]`}
        >
          Cuenta corriente
          <ArrowRight className="size-3.5 transition-transform group-hover/cc:translate-x-0.5" aria-hidden />
        </Link>
        <div className="ml-auto flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          {proveedor.telefono && (
            <a
              href={crearLinkWhatsApp(proveedor.telefono)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BOTON_ICONO} hover:text-exito`}
              aria-label={`Escribirle a ${proveedor.razonSocial} por WhatsApp`}
              title="WhatsApp"
            >
              <MessageCircle className="size-4" aria-hidden />
            </a>
          )}
          <button
            type="button"
            className={`${BOTON_ICONO} hover:text-texto`}
            aria-label={`Editar ${proveedor.razonSocial}`}
            title="Editar"
            onClick={onEditar}
          >
            <Pencil className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={`${BOTON_ICONO} hover:text-peligro`}
            aria-label={`Dar de baja ${proveedor.razonSocial}`}
            title="Dar de baja"
            onClick={onEliminar}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </li>
  )
}
