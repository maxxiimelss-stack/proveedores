// Endpoints de ProductosController ([Route("api/productos")]).
import type { ActualizarStock, Producto, ProductoCreacion } from '../types'
import { api } from './apiClient'

const RUTA = '/productos'

export const productosService = {
  /** GET /api/productos — solo productos de proveedores activos. */
  getAll: () => api.get<Producto[]>(RUTA),

  /** GET /api/productos/{id} — 404 si no existe o su proveedor está dado de baja. */
  getById: (id: number) => api.get<Producto>(`${RUTA}/${id}`),

  /** GET /api/productos/bajo-stock — productos con un mínimo configurado (> 0) y stockActual <= stockMinimo. */
  getBajoStock: () => api.get<Producto[]>(`${RUTA}/bajo-stock`),

  /** POST /api/productos — devuelve el producto creado (201 Created). */
  create: (producto: ProductoCreacion) => api.post<Producto>(RUTA, producto),

  /** PUT /api/productos/{id} — 204 No Content. */
  update: (id: number, producto: ProductoCreacion) => api.put(`${RUTA}/${id}`, producto),

  /** DELETE /api/productos/{id} — baja física. 204 No Content. */
  remove: (id: number) => api.delete(`${RUTA}/${id}`),

  /**
   * PATCH /api/productos/{id}/stock — suma o resta 1 de forma atómica en la base.
   * Si el stock quedaría negativo, la API responde 400 "El stock no puede quedar negativo.".
   */
  actualizarStock: (id: number, delta: ActualizarStock['delta']) =>
    api.patch(`${RUTA}/${id}/stock`, { delta } satisfies ActualizarStock),
}
