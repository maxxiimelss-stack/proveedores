// Piezas compartidas por las dos recepciones (de un pedido y directa, sin pedido):
// - PanelImpuestos: IVA y descuento que se aplican al precio del remito. Se precargan con la
//   configuración del proveedor (PreciosSinIva → 21%, DescuentoHabitual) y se pueden cambiar en vivo.
// - PanelCuentaCorriente: "Registrar factura en Cuenta Corriente por este total" y, si ya se pagó
//   (contra boleta), también el pago, para que stock + costos + factura + pago vayan en UNA transacción.
import { Receipt, Wallet } from 'lucide-react'
import { ALICUOTAS_IVA, MOVIMIENTO_REFERENCIA_MAX } from '../../types'
import { parsearPorcentaje } from '../../utils/costos'
import type { MedioPagoRecepcion, OpcionesRecepcion } from '../../utils/opcionesRecepcion'
import { formatearMoneda } from '../../utils/formato'
import { CLASE_CHECKBOX, CLASE_INPUT, clasesBadge } from '../ui/estilos'

interface PanelProps {
  valor: OpcionesRecepcion
  onCambiar: (cambios: Partial<OpcionesRecepcion>) => void
}

const etiquetaIva = (iva: number) => (iva === 0 ? 'Sin IVA' : `${String(iva).replace('.', ',')}%`)

export function PanelImpuestos({ valor, onCambiar }: PanelProps) {
  const descuentoInvalido = parsearPorcentaje(valor.descuento) === null
  return (
    <div className="grid grid-cols-1 gap-3 rounded-lg border border-borde bg-app p-3 sm:grid-cols-[1fr_auto]">
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-texto-2">IVA a sumar al precio del remito</legend>
        {/* Control segmentado: 3 opciones fijas, un toque en el celu. */}
        <div role="radiogroup" className="inline-flex rounded-lg border border-borde bg-surface p-0.5">
          {ALICUOTAS_IVA.map((iva) => {
            const activo = valor.iva === iva
            return (
              <button
                key={iva}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => onCambiar({ iva })}
                className={`h-8 rounded-md px-3 text-sm font-medium tabular-nums transition-colors ${
                  activo ? 'bg-acento text-sobre-acento shadow-sm shadow-sombra' : 'text-texto-2 hover:bg-elevated hover:text-texto'
                }`}
              >
                {etiquetaIva(iva)}
              </button>
            )
          })}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-xs font-medium text-texto-2">
        Descuento (%)
        <input
          className={`${CLASE_INPUT} h-9 tabular-nums sm:w-28`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={valor.descuento}
          aria-invalid={descuentoInvalido || undefined}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onCambiar({ descuento: e.target.value })}
        />
      </label>
    </div>
  )
}

interface PanelCuentaCorrienteProps extends PanelProps {
  total: number
  esContraBoleta: boolean
}

const MEDIOS: MedioPagoRecepcion[] = ['Efectivo', 'Transferencia']

export function PanelCuentaCorriente({ valor, onCambiar, total, esContraBoleta }: PanelCuentaCorrienteProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-borde p-3">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className={`mt-0.5 ${CLASE_CHECKBOX}`}
          checked={valor.registrarFactura}
          onChange={(e) => onCambiar({ registrarFactura: e.target.checked })}
        />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-sm font-medium text-texto">
            <Wallet className="size-4 text-texto-3" aria-hidden />
            Registrar factura en Cuenta Corriente por este total
          </span>
          <span className="mt-0.5 block text-xs text-texto-3 tabular-nums">
            Suma {formatearMoneda(total)} a lo que se le debe al proveedor.
          </span>
        </span>
      </label>

      {valor.registrarFactura && (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-texto-3">
              N° de remito / comprobante (opcional)
              <input
                className={CLASE_INPUT}
                value={valor.numeroComprobante}
                maxLength={MOVIMIENTO_REFERENCIA_MAX}
                autoComplete="off"
                placeholder="Ej: R-0001-00012345"
                onChange={(e) => onCambiar({ numeroComprobante: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-texto-3">
              Fecha del comprobante (vacía = ahora)
              <input
                className={CLASE_INPUT}
                type="datetime-local"
                value={valor.fecha}
                onChange={(e) => onCambiar({ fecha: e.target.value })}
              />
            </label>
          </div>

          <div className="flex flex-col gap-2 rounded-lg bg-app p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className={`mt-0.5 ${CLASE_CHECKBOX}`}
                checked={valor.yaAbonado}
                onChange={(e) => onCambiar({ yaAbonado: e.target.checked })}
              />
              <span>
                <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-texto">
                  Ya abonado / Contra boleta
                  {esContraBoleta && (
                    <span className={clasesBadge('acento')}>
                      <Receipt className="size-3" aria-hidden />
                      Proveedor contra boleta
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-texto-3">
                  Registra también el pago por el mismo importe: esta compra queda saldada ($ 0).
                </span>
              </span>
            </label>

            {valor.yaAbonado && (
              <div role="radiogroup" aria-label="Medio de pago" className="ml-7 flex flex-wrap gap-2">
                {MEDIOS.map((medio) => (
                  <label
                    key={medio}
                    className={`flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-colors ${
                      valor.medioPago === medio
                        ? 'border-acento bg-acento-suave text-acento-texto'
                        : 'border-borde bg-surface text-texto-2 hover:border-borde-fuerte'
                    }`}
                  >
                    <input
                      type="radio"
                      name="medio-pago-recepcion"
                      className="accent-acento"
                      checked={valor.medioPago === medio}
                      onChange={() => onCambiar({ medioPago: medio })}
                    />
                    {medio}
                  </label>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
