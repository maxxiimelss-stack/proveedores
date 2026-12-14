// Endpoints de PedidosController ([Route("api/pedidos")]).
import type { Pedido, PedidoCreacion } from '../types'
import { asegurarUtc } from '../utils/fechas'
import { api } from './apiClient'

const RUTA = '/pedidos'

/** Normaliza la fecha que viene del backend para que siempre se interprete como UTC. */
const normalizar = (pedido: Pedido): Pedido => ({ ...pedido, fecha: asegurarUtc(pedido.fecha) })

export const pedidosService = {
  /** GET /api/pedidos — ya viene ordenado del más reciente al más antiguo. */
  getAll: async () => (await api.get<Pedido[]>(RUTA)).map(normalizar),

  /** GET /api/pedidos/{id} */
  getById: async (id: number) => normalizar(await api.get<Pedido>(`${RUTA}/${id}`)),

  /** POST /api/pedidos — devuelve el pedido creado (201 Created). */
  create: async (pedido: PedidoCreacion) => normalizar(await api.post<Pedido>(RUTA, pedido)),

  /** PUT /api/pedidos/{id} — 204 No Content. Sin `fecha`, el backend conserva la actual. */
  update: (id: number, pedido: PedidoCreacion) => api.put(`${RUTA}/${id}`, pedido),

  /** DELETE /api/pedidos/{id} — baja física. 204 No Content. */
  remove: (id: number) => api.delete(`${RUTA}/${id}`),
}
