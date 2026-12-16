// Links "click to chat" de WhatsApp: https://wa.me/{telefono}?text={mensaje}
// El teléfono va solo con dígitos y código de país (el backend ya lo valida así: 5491112345678).
import { cantidadComoTexto } from './cantidades'
import { limpiarUnidad, pluralizarUnidad } from './unidades'

export function crearLinkWhatsApp(telefono: string, mensaje?: string): string {
  const soloDigitos = telefono.replace(/\D/g, '')
  const base = `https://wa.me/${soloDigitos}`
  // encodeURIComponent convierte espacios, tildes y saltos de línea a %20, %C3%B3, %0A, etc.
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base
}

/** Mensaje de pedido con uno o varios productos, listo para precargar en WhatsApp. */
export function crearMensajePedido(nombresProductos: string[]): string {
  const lista = nombresProductos.map((nombre) => `- ${nombre}`).join('\n')
  return `¡Hola! ¿Cómo están? Les quería hacer un pedido de:\n${lista}\n¡Gracias!`
}

export interface LineaMensajePedido {
  cantidad: number
  nombre: string
  /** null / "" = sin unidad: la línea queda "12 x Coca 2,25 L". */
  unidad?: string | null
  nota?: string | null
}

/**
 * Una línea natural, SIN precio:
 * "1/2 kg de Jamón" · "4 cajas de Tomate" · "12 x Coca 2,25 L" · "1 atado de Perejil (que esté fresco)".
 */
export function crearLineaPedido({ cantidad, nombre, unidad, nota }: LineaMensajePedido): string {
  const unidadLimpia = limpiarUnidad(unidad)
  const texto = unidadLimpia
    ? `${cantidadComoTexto(cantidad)} ${pluralizarUnidad(unidadLimpia, cantidad)} de ${nombre}`
    : `${cantidadComoTexto(cantidad)} x ${nombre}`
  const notaLimpia = nota?.trim()
  return notaLimpia ? `${texto} (${notaLimpia})` : texto
}

/**
 * Mensaje de pedido CON cantidades y SIN precios (los costos son solo para control interno).
 * Recibe solo los ítems a pedir: quien llama ya filtró los de cantidad 0.
 */
export function crearMensajePedidoConCantidades(nombreProveedor: string, items: LineaMensajePedido[]): string {
  const lista = items.map((item) => `• ${crearLineaPedido(item)}`).join('\n')
  return `¡Hola ${nombreProveedor}! ¿Cómo andan? Les paso el pedido:\n\n${lista}\n\n¡Muchas gracias!`
}

/** Copia texto al portapapeles. Devuelve false si el navegador no lo permite (ej: sin HTTPS). */
export async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}
