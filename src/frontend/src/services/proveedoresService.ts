// Endpoints de ProveedoresController ([Route("api/proveedores")]).
import type { Proveedor, ProveedorCreacion } from '../types'
import { api } from './apiClient'

const RUTA = '/proveedores'

export const proveedoresService = {
  /** GET /api/proveedores — solo activos, con pedidosMes y montoMes del mes corriente. */
  getAll: () => api.get<Proveedor[]>(RUTA),

  /** GET /api/proveedores/{id} — 404 si no existe o está dado de baja. */
  getById: (id: number) => api.get<Proveedor>(`${RUTA}/${id}`),

  /** POST /api/proveedores — devuelve el proveedor creado (201 Created). */
  create: (proveedor: ProveedorCreacion) => api.post<Proveedor>(RUTA, proveedor),

  /** PUT /api/proveedores/{id} — 204 No Content. */
  update: (id: number, proveedor: ProveedorCreacion) => api.put(`${RUTA}/${id}`, proveedor),

  /**
   * DELETE /api/proveedores/{id} — baja LÓGICA (Activo = false). 204 No Content.
   * Sus productos y pedidos dejan de aparecer en los listados, pero no se borran.
   */
  remove: (id: number) => api.delete(`${RUTA}/${id}`),
}
