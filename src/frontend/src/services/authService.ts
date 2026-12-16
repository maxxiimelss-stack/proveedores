// Endpoints de AuthController ([Route("api/auth")]).
import type { Login, RespuestaAutenticacion } from '../types'
import { api, RUTA_LOGIN } from './apiClient'
import { guardarSesion } from './sesion'

export const authService = {
  /** POST /api/auth/login — si es correcto, guarda la sesión. 401 si las credenciales no coinciden. */
  login: async (credenciales: Login) => {
    const respuesta = await api.post<RespuestaAutenticacion>(RUTA_LOGIN, credenciales)
    guardarSesion(respuesta)
    return respuesta
  },
}
