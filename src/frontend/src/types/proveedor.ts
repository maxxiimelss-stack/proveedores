// Espejo de los DTOs de Proveedores del backend (StockControl.API/DTOs).

/** Lo que devuelven GET /api/proveedores y GET /api/proveedores/{id} (ProveedorDTO). */
export interface Proveedor {
  id: number
  razonSocial: string
  /** Solo dígitos con código de país, ej: "5491112345678". Listo para usar en wa.me. */
  telefono: string
  esContraBoleta: boolean
  /** Porcentaje de descuento fijo (0 a 100). Se precarga en la recepción. */
  descuentoHabitual: number
  /** true = sus remitos vienen netos de IVA: la recepción precarga IVA 21%. */
  preciosSinIva: boolean
  /** El listado solo trae activos: la baja es lógica (DELETE pone Activo = false). */
  activo: boolean
  /** Cantidad de pedidos del mes corriente (calculado en UTC por el backend). */
  pedidosMes: number
  /** Suma de MontoTotal de los pedidos del mes corriente, en ARS. */
  montoMes: number
}

/** Body de POST /api/proveedores y PUT /api/proveedores/{id} (ProveedorCreacionDTO). */
export interface ProveedorCreacion {
  /** Requerido, máximo 150 caracteres. */
  razonSocial: string
  /** Requerido. Debe cumplir TELEFONO_REGEX. */
  telefono: string
  /** Opcional: en un PUT, si no se envía, el backend conserva el valor actual. */
  esContraBoleta?: boolean
  /** Opcional, de 0 a 100 con hasta 2 decimales. */
  descuentoHabitual?: number
  preciosSinIva?: boolean
}

/** Mismas reglas que las DataAnnotations del backend, para validar antes de enviar. */
export const PROVEEDOR_RAZON_SOCIAL_MAX = 150
export const DESCUENTO_MAX = 100
export const TELEFONO_REGEX = /^[1-9]\d{9,14}$/
export const TELEFONO_MENSAJE =
  'El teléfono debe tener solo dígitos e incluir el código de país (ej: 5491112345678).'
