// Espejo de los DTOs de AuthController (StockControl.API/DTOs).

/** Body de POST /api/auth/login (LoginDTO). */
export interface Login {
  username: string
  password: string
}

/** Respuesta de POST /api/auth/login (RespuestaAutenticacionDTO). */
export interface RespuestaAutenticacion {
  token: string
  /** ISO en UTC. */
  expiracion: string
  username: string
  rol: string
}

/** Lo que guardamos en localStorage: es la misma respuesta del login. */
export type Sesion = RespuestaAutenticacion
