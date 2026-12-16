// Espejo de los DTOs de UsuariosController (StockControl.API/DTOs/UsuarioDTOs.cs).

/** GET /api/usuarios (UsuarioDTO). Nunca trae la contraseña ni su hash. */
export interface Usuario {
  id: number
  username: string
  rol: string
}

/** Body de POST /api/usuarios (CrearUsuarioDTO). Sin rol: todos son administradores. */
export interface UsuarioCreacion {
  username: string
  password: string
}

// Mismas reglas que el backend.
export const USUARIO_REGEX = /^[a-zA-Z0-9._-]{3,50}$/
export const USUARIO_MENSAJE = 'Entre 3 y 50 caracteres, sin espacios: letras, números, punto, guion o guion bajo.'
export const PASSWORD_MIN = 6
/** BCrypt solo mira los primeros 72 bytes: el backend rechaza contraseñas más largas. */
export const PASSWORD_MAX_BYTES = 72
