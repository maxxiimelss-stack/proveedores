// Endpoints de PedidosController ([Route("api/pedidos")]).
import type { Pedido, PedidoArmadoCreacion, PedidoCreacion, RecepcionDirecta, RecepcionPedido, RecepcionResultado } from '../types'
import { asegurarUtc } from '../utils/fechas'
import { api } from './apiClient'

const RUTA = '/pedidos'

/** Normaliza las fechas que vienen del backend para que siempre se interpreten como UTC. */
const normalizar = (pedido: Pedido): Pedido => ({
  ...pedido,
  fecha: asegurarUtc(pedido.fecha),
  fechaRecepcion: pedido.fechaRecepcion ? asegurarUtc(pedido.fechaRecepcion) : null,
})

export const pedidosService = {
  /** GET /api/pedidos — ya viene ordenado del más reciente al más antiguo. */
  getAll: async () => (await api.get<Pedido[]>(RUTA)).map(normalizar),

  /** GET /api/pedidos/{id} */
  getById: async (id: number) => normalizar(await api.get<Pedido>(`${RUTA}/${id}`)),

  /** POST /api/pedidos — devuelve el pedido creado (201 Created). */
  create: async (pedido: PedidoCreacion) => normalizar(await api.post<Pedido>(RUTA, pedido)),

  /** POST /api/pedidos/armar — crea un pedido Pendiente con sus productos (201 Created). */
  armar: async (pedido: PedidoArmadoCreacion) => normalizar(await api.post<Pedido>(`${RUTA}/armar`, pedido)),

  /**
   * POST /api/pedidos/{id}/recibir — pasa a Recibido, suma el stock, actualiza costos y (si se pidió)
   * registra factura y pago en la cuenta corriente, todo en una transacción.
   * 409 si ya estaba recibido (ej: lo recibieron desde otro celular).
   */
  recibir: (id: number, recepcion: RecepcionPedido) => api.post<RecepcionResultado>(`${RUTA}/${id}/recibir`, recepcion),

  /** POST /api/pedidos/recepcion-directa — carga una boleta sin pedido previo (crea un pedido ya Recibido). 201. */
  recepcionDirecta: (recepcion: RecepcionDirecta) => api.post<RecepcionResultado>(`${RUTA}/recepcion-directa`, recepcion),

  /** PUT /api/pedidos/{id} — 204 No Content. Sin `fecha`, el backend conserva la actual. Solo pedidos cargados a mano. */
  update: (id: number, pedido: PedidoCreacion) => api.put(`${RUTA}/${id}`, pedido),

  /** DELETE /api/pedidos/{id} — baja física. 204 No Content. */
  remove: (id: number) => api.delete(`${RUTA}/${id}`),
}
