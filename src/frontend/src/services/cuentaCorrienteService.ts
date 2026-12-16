// Endpoints de CuentaCorrienteController ([Route("api/proveedores/{proveedorId}/cuenta-corriente")]).
import type { CuentaCorriente, FacturaCreacion, MovimientoCuentaCorriente, PagoCreacion } from '../types'
import { asegurarUtc } from '../utils/fechas'
import { api } from './apiClient'

const ruta = (proveedorId: number) => `/proveedores/${proveedorId}/cuenta-corriente`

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

  /** DELETE .../facturas/{id} — ANULA (baja lógica): sigue en el historial pero no suma al saldo. 204. */
  anularFactura: (proveedorId: number, facturaId: number) => api.delete(`${ruta(proveedorId)}/facturas/${facturaId}`),

  /** DELETE .../pagos/{id} — ANULA el pago. 204. */
  anularPago: (proveedorId: number, pagoId: number) => api.delete(`${ruta(proveedorId)}/pagos/${pagoId}`),
}
