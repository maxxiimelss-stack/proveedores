// Espejo de los DTOs de Cuenta Corriente del backend (StockControl.API/DTOs).

/** Valores de MovimientoCuentaCorrienteDTO.Tipo (TiposMovimiento en C#). */
export type TipoMovimiento = 'Factura' | 'Pago' | 'NotaCredito'

/** Una línea del historial: factura, pago o nota de crédito con la misma forma (MovimientoCuentaCorrienteDTO). */
export interface MovimientoCuentaCorriente {
  /** Id en su tabla. Ojo: una factura y un pago pueden tener el mismo id → la key es tipo + id. */
  id: number
  tipo: TipoMovimiento
  /** ISO en UTC (el servicio la normaliza con "Z"). */
  fecha: string
  monto: number
  /** Descripción de la factura, observación del pago o motivo de la nota de crédito. */
  descripcion: string | null
  /** N° de comprobante (factura / nota de crédito) o medio de pago (pago). */
  referencia: string | null
  anulado: boolean
  fechaAnulacion: string | null
  /** Saldo justo después de este movimiento. Un anulado no lo modifica. */
  saldoAcumulado: number
}

/** Respuesta de GET /api/proveedores/{id}/cuenta-corriente (CuentaCorrienteDTO). */
export interface CuentaCorriente {
  proveedorId: number
  razonSocial: string
  totalFacturado: number
  /** Solo plata que salió de verdad (pagos). */
  totalPagado: number
  /** Notas de crédito / ajustes: restan deuda pero no son pagos. */
  totalNotasCredito: number
  /** totalFacturado − totalPagado − totalNotasCredito. Positivo = le debemos; negativo = saldo a favor nuestro. */
  saldo: number
  /** Del más antiguo al más reciente. */
  movimientos: MovimientoCuentaCorriente[]
}

/** Body de POST .../cuenta-corriente/facturas (FacturaCreacionDTO). */
export interface FacturaCreacion {
  /** Mayor a 0 (Range(0.01, ...) en el backend). */
  monto: number
  /** Opcional, ISO en UTC. Si no va, el backend usa la fecha y hora actual. */
  fecha?: string
  descripcion?: string
  numeroComprobante?: string
}

/** Medios de pago admitidos (MediosPago en C#). */
export const MEDIOS_PAGO = ['Efectivo', 'Transferencia', 'Otro'] as const
export type MedioPago = (typeof MEDIOS_PAGO)[number]

/** Body de POST .../cuenta-corriente/pagos (PagoCreacionDTO). */
export interface PagoCreacion {
  monto: number
  fecha?: string
  observacion?: string
  metodoPago?: MedioPago
}

/** Body de POST .../cuenta-corriente/notas-credito (NotaCreditoCreacionDTO). */
export interface NotaCreditoCreacion {
  monto: number
  fecha?: string
  motivo?: string
  numeroComprobante?: string
}

/** Límites de validación del backend, para reusarlos en los formularios. */
export const MOVIMIENTO_MONTO_MINIMO = 0.01
export const MOVIMIENTO_DESCRIPCION_MAX = 250
export const MOVIMIENTO_REFERENCIA_MAX = 50
