// Pantalla de Cuenta Corriente de UN proveedor (/proveedores/:id/cuenta-corriente):
// resumen del saldo, historial de facturas y pagos, y alta / anulación de movimientos.
// Es una página "de detalle" (como un GET /api/proveedores/{id}) a la que se llega desde la tarjeta del proveedor.
import { ArrowLeft, Banknote, FilePlus, ReceiptText } from 'lucide-react'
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
import type { MovimientoCuentaCorriente, TipoMovimiento } from '../types'
import { formatearMoneda } from '../utils/formato'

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
    if (formulario === 'Factura') {
      await cuentaCorrienteService.registrarFactura(proveedorId, {
        monto: datos.monto,
        fecha: datos.fecha,
        descripcion: datos.descripcion,
        numeroComprobante: datos.referencia,
      })
      toast.exito(`Factura de ${formatearMoneda(datos.monto)} registrada.`)
    } else {
      await cuentaCorrienteService.registrarPago(proveedorId, {
        monto: datos.monto,
        fecha: datos.fecha,
        observacion: datos.descripcion,
        metodoPago: datos.referencia,
      })
      toast.exito(`Pago de ${formatearMoneda(datos.monto)} registrado.`)
    }
    setFormulario(null)
    // Se recarga todo desde el backend: el saldo es la única fuente de verdad, no lo recalculamos en el front.
    cuenta.recargar()
  }

  async function anular() {
    if (!aAnular) return
    if (aAnular.tipo === 'Factura') await cuentaCorrienteService.anularFactura(proveedorId, aAnular.id)
    else await cuentaCorrienteService.anularPago(proveedorId, aAnular.id)
    toast.exito(aAnular.tipo === 'Factura' ? 'La factura se anuló.' : 'El pago se anuló.')
    setAAnular(null)
    cuenta.recargar()
  }

  const volver = (
    <Link
      to="/proveedores"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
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
          <h2 id="titulo-historial" className="mb-2.5 px-1 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
            Historial
          </h2>
          {movimientos.length === 0 ? (
            <EstadoVacio
              icono={ReceiptText}
              titulo="Sin movimientos todavía"
              descripcion="Cargá las facturas del proveedor y los pagos que le hagas: el saldo se calcula solo."
            />
          ) : (
            <ul className="divide-y divide-zinc-800/70 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              {movimientos.map((movimiento) => (
                // Factura 3 y Pago 3 pueden convivir: la key combina tipo e id.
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

      <Modal
        abierto={formulario !== null}
        titulo={formulario === 'Factura' ? 'Nueva factura' : 'Registrar pago'}
        onCerrar={() => setFormulario(null)}
      >
        {formulario && <MovimientoForm tipo={formulario} onGuardar={guardar} onCancelar={() => setFormulario(null)} />}
      </Modal>

      <ConfirmarDialog
        abierto={aAnular !== null}
        titulo={aAnular?.tipo === 'Factura' ? 'Anular factura' : 'Anular pago'}
        mensaje={
          aAnular && (
            <>
              ¿Anular {aAnular.tipo === 'Factura' ? 'la factura' : 'el pago'} de{' '}
              <strong className="font-medium text-zinc-100">{formatearMoneda(aAnular.monto)}</strong>? Va a seguir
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
