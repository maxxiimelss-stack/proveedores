// Lógica PURA de las opciones de recepción (sin JSX): estado inicial según el proveedor y armado del body.
// Vive separada de components/pedidos/OpcionesRecepcion.tsx para que ese archivo exporte solo componentes
// (requisito del Fast Refresh de Vite) y para poder reusarla en las dos recepciones.
import type { AlicuotaIva, Proveedor, RegistroCuentaCorriente } from '../types'
import { parsearPorcentaje } from './costos'
import { desdeInputFechaHora } from './fechas'

export type MedioPagoRecepcion = NonNullable<RegistroCuentaCorriente['medioPago']>

/** Estado del formulario (strings donde hay <input>). */
export interface OpcionesRecepcion {
  iva: AlicuotaIva
  descuento: string
  registrarFactura: boolean
  numeroComprobante: string
  /** Valor de <input type="datetime-local">; vacío = ahora. */
  fecha: string
  yaAbonado: boolean
  medioPago: MedioPagoRecepcion
}

/** Valores iniciales según cómo trabaja el proveedor. Sin proveedor (no debería pasar): todo en 0. */
export function opcionesIniciales(proveedor: Proveedor | undefined): OpcionesRecepcion {
  return {
    iva: proveedor?.preciosSinIva ? 21 : 0,
    descuento: proveedor?.descuentoHabitual ? String(proveedor.descuentoHabitual).replace('.', ',') : '',
    registrarFactura: true,
    numeroComprobante: '',
    fecha: '',
    // Contra boleta = se paga al recibir: proponemos registrar el pago en el mismo paso.
    yaAbonado: proveedor?.esContraBoleta ?? false,
    medioPago: 'Efectivo',
  }
}

/** Convierte el estado al pedazo común del body (RecepcionBaseDTO). Devuelve un error legible si algo no cierra. */
export function armarOpciones(o: OpcionesRecepcion):
  | { ok: true; valor: { ivaPorcentaje: AlicuotaIva; descuentoPorcentaje: number; cuentaCorriente: RegistroCuentaCorriente } }
  | { ok: false; error: string } {
  const descuento = parsearPorcentaje(o.descuento)
  if (descuento === null) return { ok: false, error: 'El descuento tiene que ser un porcentaje de 0 a 100 (hasta 2 decimales).' }
  if (o.fecha && Number.isNaN(new Date(o.fecha).getTime())) return { ok: false, error: 'La fecha del comprobante no es válida.' }

  return {
    ok: true,
    valor: {
      ivaPorcentaje: o.iva,
      descuentoPorcentaje: descuento,
      cuentaCorriente: {
        registrarFactura: o.registrarFactura,
        numeroComprobante: o.numeroComprobante.trim() || undefined,
        fecha: o.fecha ? desdeInputFechaHora(o.fecha) : undefined,
        yaAbonado: o.registrarFactura && o.yaAbonado,
        medioPago: o.registrarFactura && o.yaAbonado ? o.medioPago : undefined,
      },
    },
  }
}

