// Pantalla de Cuenta Corriente de UN proveedor (/proveedores/:id/cuenta-corriente):
// resumen del saldo, historial de facturas, pagos y notas de crédito, y alta / anulación de movimientos.
// Es una página "de detalle" (como un GET /api/proveedores/{id}) a la que se llega desde la tarjeta del proveedor.
import { ArrowLeft, Banknote, FileMinus, FilePlus, ReceiptText } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { MovimientoForm, type DatosMovimiento } from '../components/cuentaCorriente/MovimientoForm'
import { MovimientoItem } from '../components/cuentaCorriente/MovimientoItem'
import { ResumenCuenta } from '../components/cuentaCorriente/ResumenCuenta'
import { Boton } from '../components/ui/Boton'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { cuentaCorrienteService } from '../services'
import type { MedioPago, MovimientoCuentaCorriente, TipoMovimiento } from '../types'
import { formatearMoneda } from '../utils/formato'

/** Textos por tipo de movimiento (género incluido: "la factura" / "el pago"). */
const TEXTOS: Record<TipoMovimiento, { tituloAlta: string; conArticulo: string; registrado: string; anulado: string }> = {
  Factura: { tituloAlta: 'Nueva factura', conArticulo: 'la factura', registrado: 'Factura registrada', anulado: 'La factura se anuló.' },
  Pago: { tituloAlta: 'Registrar pago', conArticulo: 'el pago', registrado: 'Pago registrado', anulado: 'El pago se anuló.' },
  NotaCredito: {
    tituloAlta: 'Nota de crédito / ajuste',
    conArticulo: 'la nota de crédito',
    registrado: 'Nota de crédito registrada',
    anulado: 'La nota de crédito se anuló.',
  },
}

export function CuentaCorrientePage() {
  const { id } = useParams()
  const proveedorId = Number(id)
  const idValido = Number.isInteger(proveedorId) && proveedorId > 0

  const toast = useToast()
  const [formulario, setFormulario] = useState<TipoMovimiento | null>(null)
  const [aAnular, setAAnular] = useState<MovimientoCuentaCorriente | null>(null)

  // useApi necesita una función ESTABLE: useCallback la recrea solo si cambia el id de la URL.
  const cargar = useCallback(() => cuentaCorrienteService.get(proveedorId), [proveedorId])
  const cuenta = useApi(cargar)

  // El backend devuelve del más antiguo al más reciente (para calcular el saldo acumulado);
  // en pantalla mostramos lo último arriba, como en Pedidos o en la app del banco.
  const movimientos = useMemo(() => [...(cuenta.data?.movimientos ?? [])].reverse(), [cuenta.data])

  async function guardar(datos: DatosMovimiento) {
    if (!formulario) return
    if (formulario === 'Factura') {
      await cuentaCorrienteService.registrarFactura(proveedorId, {
        monto: datos.monto,
        fecha: datos.fecha,
        descripcion: datos.descripcion,
        numeroComprobante: datos.referencia,
      })
    } else if (formulario === 'Pago') {
      await cuentaCorrienteService.registrarPago(proveedorId, {
        monto: datos.monto,
        fecha: datos.fecha,
        observacion: datos.descripcion,
        // MovimientoForm solo deja elegir uno de MEDIOS_PAGO (o ninguno) para los pagos.
        metodoPago: datos.referencia as MedioPago | undefined,
      })
    } else {
      await cuentaCorrienteService.registrarNotaCredito(proveedorId, {
        monto: datos.monto,
        fecha: datos.fecha,
        motivo: datos.descripcion,
        numeroComprobante: datos.referencia,
      })
    }
    toast.exito(`${TEXTOS[formulario].registrado}: ${formatearMoneda(datos.monto)}.`)
    setFormulario(null)
    // Se recarga todo desde el backend: el saldo es la única fuente de verdad, no lo recalculamos en el front.
    cuenta.recargar()
  }

  async function anular() {
    if (!aAnular) return
    await cuentaCorrienteService.anular(proveedorId, aAnular.tipo, aAnular.id)
    toast.exito(TEXTOS[aAnular.tipo].anulado)
    setAAnular(null)
    cuenta.recargar()
  }

  const volver = (
    <Link
      to="/proveedores"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-texto-2 transition-colors hover:text-texto"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Proveedores
    </Link>
  )

  if (!idValido) {
    return (
      <>
        {volver}
        <EstadoError mensaje="El proveedor indicado no es válido." />
      </>
    )
  }

  let contenido
  if (cuenta.error && !cuenta.data) {
    contenido = <EstadoError mensaje={cuenta.error} onReintentar={cuenta.recargar} />
  } else if (!cuenta.data) {
    contenido = <EstadoCargando texto="Cargando cuenta corriente..." />
  } else {
    contenido = (
      <div className="flex flex-col gap-8">
        <ResumenCuenta cuenta={cuenta.data} />

        <section aria-labelledby="titulo-historial">
          <h2 id="titulo-historial" className="mb-2.5 px-1 text-[11px] font-medium tracking-wider text-texto-3 uppercase">
            Historial
          </h2>
          {movimientos.length === 0 ? (
            <EstadoVacio
              icono={ReceiptText}
              titulo="Sin movimientos todavía"
              descripcion="Cargá las facturas del proveedor, los pagos que le hagas y las notas de crédito: el saldo se calcula solo."
            />
          ) : (
            <ul className="divide-y divide-borde overflow-hidden rounded-xl border border-borde bg-surface shadow-sm shadow-sombra">
              {movimientos.map((movimiento) => (
                // Factura 3, Pago 3 y Nota de crédito 3 pueden convivir: la key combina tipo e id.
                <MovimientoItem
                  key={`${movimiento.tipo}-${movimiento.id}`}
                  movimiento={movimiento}
                  onAnular={() => setAAnular(movimiento)}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    )
  }

  const acciones = cuenta.data && (
    <>
      <Boton variante="secundario" icono={FileMinus} onClick={() => setFormulario('NotaCredito')}>
        Nota de crédito
      </Boton>
      <Boton variante="secundario" icono={Banknote} onClick={() => setFormulario('Pago')}>
        Registrar pago
      </Boton>
      <Boton icono={FilePlus} onClick={() => setFormulario('Factura')}>
        Nueva factura
      </Boton>
    </>
  )

  return (
    <>
      {volver}
      <EncabezadoPagina titulo={cuenta.data?.razonSocial ?? 'Cuenta corriente'} subtitulo="Cuenta corriente" acciones={acciones} />

      {contenido}

      <Modal abierto={formulario !== null} titulo={formulario ? TEXTOS[formulario].tituloAlta : ''} onCerrar={() => setFormulario(null)}>
        {formulario && (
          <>
            {formulario === 'NotaCredito' && (
              <p className="mb-4 text-sm text-texto-2">
                Resta del saldo como un pago, pero queda registrada aparte: no cuenta como plata que salió.
              </p>
            )}
            <MovimientoForm tipo={formulario} onGuardar={guardar} onCancelar={() => setFormulario(null)} />
          </>
        )}
      </Modal>

      <ConfirmarDialog
        abierto={aAnular !== null}
        titulo={aAnular ? `Anular ${TEXTOS[aAnular.tipo].conArticulo.split(' ').slice(1).join(' ')}` : ''}
        mensaje={
          aAnular && (
            <>
              ¿Anular {TEXTOS[aAnular.tipo].conArticulo} de{' '}
              <strong className="font-medium text-texto">{formatearMoneda(aAnular.monto)}</strong>? Va a seguir
              apareciendo tachado en el historial, pero deja de contar para el saldo. No se puede deshacer.
            </>
          )
        }
        textoConfirmar="Anular"
        onConfirmar={anular}
        onCerrar={() => setAAnular(null)}
      />
    </>
  )
}
