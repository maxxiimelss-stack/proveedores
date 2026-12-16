// Endpoints de CuentaCorrienteController ([Route("api/proveedores/{proveedorId}/cuenta-corriente")]).
import type { CuentaCorriente, FacturaCreacion, MovimientoCuentaCorriente, NotaCreditoCreacion, PagoCreacion, TipoMovimiento } from '../types'
import { asegurarUtc } from '../utils/fechas'
import { api } from './apiClient'

const ruta = (proveedorId: number) => `/proveedores/${proveedorId}/cuenta-corriente`

/** Segmento de la URL de cada tipo de movimiento. */
const SEGMENTO: Record<TipoMovimiento, string> = { Factura: 'facturas', Pago: 'pagos', NotaCredito: 'notas-credito' }

/** Normaliza las fechas del backend para que siempre se interpreten como UTC (ver utils/fechas.ts). */
const normalizarMovimiento = (m: MovimientoCuentaCorriente): MovimientoCuentaCorriente => ({
  ...m,
  fecha: asegurarUtc(m.fecha),
  fechaAnulacion: m.fechaAnulacion ? asegurarUtc(m.fechaAnulacion) : null,
})

export const cuentaCorrienteService = {
  /** GET — resumen (totales y saldo) + historial del más antiguo al más reciente. 404 si el proveedor no existe o está dado de baja. */
  get: async (proveedorId: number) => {
    const cuenta = await api.get<CuentaCorriente>(ruta(proveedorId))
    return { ...cuenta, movimientos: cuenta.movimientos.map(normalizarMovimiento) }
  },

  /** POST .../facturas — 201 Created. No usamos la respuesta: después de guardar se recarga el resumen completo. */
  registrarFactura: (proveedorId: number, factura: FacturaCreacion) =>
    api.post<unknown>(`${ruta(proveedorId)}/facturas`, factura),

  /** POST .../pagos — 201 Created. */
  registrarPago: (proveedorId: number, pago: PagoCreacion) => api.post<unknown>(`${ruta(proveedorId)}/pagos`, pago),

  /** POST .../notas-credito — 201 Created. Resta del saldo pero no cuenta como pago. */
  registrarNotaCredito: (proveedorId: number, nota: NotaCreditoCreacion) =>
    api.post<unknown>(`${ruta(proveedorId)}/notas-credito`, nota),

  /** DELETE .../{facturas|pagos|notas-credito}/{id} — ANULA (baja lógica): sigue en el historial pero no cuenta para el saldo. 204. */
  anular: (proveedorId: number, tipo: TipoMovimiento, id: number) =>
    api.delete(`${ruta(proveedorId)}/${SEGMENTO[tipo]}/${id}`),
}
