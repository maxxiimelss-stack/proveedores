// Links "click to chat" de WhatsApp: https://wa.me/{telefono}?text={mensaje}
// El teléfono va solo con dígitos y código de país (el backend ya lo valida así: 5491112345678).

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

/**
 * Mensaje de pedido CON cantidades y SIN precios (los costos son solo para control interno).
 * Ej: "¡Hola Distribuidora Sur! ¿Cómo andan? Les paso el pedido:\n• 12 x Azúcar 1 kg\n...\n¡Muchas gracias!"
 */
export function crearMensajePedidoConCantidades(
  nombreProveedor: string,
  items: { cantidad: number; nombre: string }[],
): string {
  const lista = items.map((item) => `• ${item.cantidad} x ${item.nombre}`).join('\n')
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
