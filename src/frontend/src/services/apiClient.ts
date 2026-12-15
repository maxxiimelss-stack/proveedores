// Cliente HTTP base: el único lugar que habla con `fetch`.
// Los servicios de cada recurso (productos, proveedores, pedidos) se apoyan en esto,
// así la URL base, los headers, el timeout y la traducción de errores viven en un solo lugar.
// También es el único que agrega el JWT (Authorization: Bearer) y reacciona a un 401.
import { cerrarSesion, obtenerToken } from './sesion'

const TIMEOUT_MS = 15_000

/** URL base sin barra final, leída de VITE_API_URL (ver .env.example). */
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/**
 * Error que lanzan todos los servicios. Equivale a una excepción propia en C#
 * (tipo `class ApiException : Exception { public int Status; ... }`).
 */
export class ApiError extends Error {
  /** Código HTTP. 0 = no hubo respuesta (API caída, sin red, CORS o timeout). */
  readonly status: number
  /** Errores de validación por campo, si la API devolvió un ValidationProblemDetails. */
  readonly erroresPorCampo: Record<string, string[]>

  constructor(mensaje: string, status: number, erroresPorCampo: Record<string, string[]> = {}) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
    this.erroresPorCampo = erroresPorCampo
  }
}

/** Devuelve un mensaje legible para mostrar en un toast, sea cual sea el error. */
export function obtenerMensajeError(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado.'
}

type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * Hace la request y devuelve el body ya parseado como T.
 * Si la respuesta es 204 No Content (PUT, PATCH, DELETE del backend) devuelve undefined.
 */
async function request<T>(metodo: MetodoHttp, ruta: string, body?: unknown): Promise<T> {
  if (!API_URL) {
    throw new ApiError('Falta configurar VITE_API_URL (ver .env.example).', 0)
  }

  const token = obtenerToken()

  let respuesta: Response
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (error) {
    // fetch solo "tira" cuando no hubo respuesta HTTP: red caída, API apagada, CORS o timeout.
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError('La API tardó demasiado en responder. Probá de nuevo.', 0)
    }
    throw new ApiError('No se pudo conectar con la API. ¿Está levantado el backend?', 0)
  }

  // 401 con token = el token venció o es inválido: se borra la sesión y RutaProtegida manda al login.
  // (Un 401 SIN token es el login con credenciales incorrectas: ahí solo se muestra el mensaje.)
  if (respuesta.status === 401 && token) {
    cerrarSesion()
    throw new ApiError('Tu sesión expiró. Ingresá de nuevo.', 401)
  }

  if (!respuesta.ok) {
    throw await construirError(respuesta)
  }

  if (respuesta.status === 204) {
    return undefined as T
  }

  const texto = await respuesta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

/** Forma de ProblemDetails / ValidationProblemDetails que devuelve ASP.NET Core. */
interface ProblemDetails {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string[]>
}

/**
 * Traduce una respuesta de error del backend a ApiError. El backend devuelve tres formas:
 * 1. Validación de DataAnnotations ([ApiController]) → JSON con `errors: { Campo: ["msg"] }`.
 * 2. BadRequest("mensaje") → el mensaje como texto plano (o como string JSON entre comillas).
 * 3. NotFound() / errores 500 → ProblemDetails con `title`, o body vacío.
 */
async function construirError(respuesta: Response): Promise<ApiError> {
  const texto = await respuesta.text().catch(() => '')
  let cuerpo: unknown = texto
  try {
    cuerpo = texto ? JSON.parse(texto) : ''
  } catch {
    // No era JSON: nos quedamos con el texto plano.
  }

  if (typeof cuerpo === 'string' && cuerpo.trim()) {
    return new ApiError(cuerpo.trim(), respuesta.status)
  }

  if (cuerpo && typeof cuerpo === 'object') {
    const problema = cuerpo as ProblemDetails
    if (problema.errors && Object.keys(problema.errors).length > 0) {
      const mensajes = Object.values(problema.errors).flat()
      return new ApiError(mensajes.join(' '), respuesta.status, problema.errors)
    }
    if (problema.detail) {
      return new ApiError(problema.detail, respuesta.status)
    }
  }

  return new ApiError(mensajePorStatus(respuesta.status), respuesta.status)
}

function mensajePorStatus(status: number): string {
  if (status === 400) return 'Los datos enviados no son válidos.'
  if (status === 401) return 'Usuario o contraseña incorrectos.'
  if (status === 403) return 'No tenés permisos para hacer esto.'
  if (status === 429) return 'Demasiados intentos. Esperá un minuto y probá de nuevo.'
  if (status === 404) return 'No se encontró el registro (puede que ya haya sido eliminado).'
  if (status >= 500) return 'Error interno del servidor. Probá de nuevo en unos minutos.'
  return `La API respondió con un error (${status}).`
}

/** Atajos tipados, al estilo de HttpClient.GetFromJsonAsync<T>() en .NET. */
export const api = {
  get: <T>(ruta: string) => request<T>('GET', ruta),
  post: <T>(ruta: string, body: unknown) => request<T>('POST', ruta, body),
  put: (ruta: string, body: unknown) => request<void>('PUT', ruta, body),
  patch: (ruta: string, body: unknown) => request<void>('PATCH', ruta, body),
  delete: (ruta: string) => request<void>('DELETE', ruta),
}
