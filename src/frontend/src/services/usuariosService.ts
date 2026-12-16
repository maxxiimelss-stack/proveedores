// Endpoints de UsuariosController ([Route("api/usuarios")]). Todos exigen sesión: no hay registro público.
import type { Usuario, UsuarioCreacion } from '../types'
import { api } from './apiClient'

const RUTA = '/usuarios'

export const usuariosService = {
  /** GET /api/usuarios — ordenados alfabéticamente. */
  getAll: () => api.get<Usuario[]>(RUTA),

  /** POST /api/usuarios — 201 Created con el usuario. 400 si el nombre ya existe (sin distinguir mayúsculas). */
  create: (usuario: UsuarioCreacion) => api.post<Usuario>(RUTA, usuario),

  /** PUT /api/usuarios/{id}/password — 204 No Content. */
  cambiarPassword: (id: number, password: string) => api.put(`${RUTA}/${id}/password`, { password }),

  /** DELETE /api/usuarios/{id} — borrado físico. 400 si es tu propio usuario o el último que queda. */
  remove: (id: number) => api.delete(`${RUTA}/${id}`),
}
