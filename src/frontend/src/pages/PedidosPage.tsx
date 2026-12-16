// Pantalla de Pedidos: arriba los pendientes de recibir; abajo el historial del más reciente al más antiguo,
// agrupado por día (hora local). Desde acá se arma un pedido nuevo, se recibe la mercadería o se carga uno a mano.
import { ClipboardList, PackageOpen, PackagePlus, Plus, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PedidoFila } from '../components/pedidos/PedidoFila'
import { PedidoForm } from '../components/pedidos/PedidoForm'
import { RecepcionDirectaForm } from '../components/pedidos/RecepcionDirectaForm'
import { RecepcionForm } from '../components/pedidos/RecepcionForm'
import { Boton } from '../components/ui/Boton'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { clasesBoton } from '../components/ui/estilos'
import { Modal } from '../components/ui/Modal'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { pedidosService, proveedoresService } from '../services'
import type { Pedido, PedidoCreacion, RecepcionDirecta, RecepcionPedido, RecepcionResultado } from '../types'
import { claveDia } from '../utils/fechas'
import { formatearDia, formatearMoneda } from '../utils/formato'
import { compararTexto } from '../utils/texto'
import { copiarAlPortapapeles, crearMensajePedidoConCantidades } from '../utils/whatsapp'

type EstadoFormulario = { pedido?: Pedido } | null

interface GrupoDia {
  clave: string
  pedidos: Pedido[]
}

/** Ordena por fecha descendente y agrupa por día local. El backend ya ordena, pero tras crear/editar lo garantizamos acá. */
function agruparPorDia(pedidos: Pedido[]): GrupoDia[] {
  const ordenados = [...pedidos].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))
  const grupos: GrupoDia[] = []
  for (const pedido of ordenados) {
    const clave = claveDia(pedido.fecha)
    const ultimo = grupos.at(-1)
    if (ultimo?.clave === clave) ultimo.pedidos.push(pedido)
    else grupos.push({ clave, pedidos: [pedido] })
  }
  return grupos
}

const CLASE_LISTA = 'divide-y divide-borde overflow-hidden rounded-xl border border-borde bg-surface'
const CLASE_TITULO_SECCION = 'mb-2.5 px-1 text-[11px] font-medium tracking-wider text-texto-3 uppercase'

export function PedidosPage() {
  const toast = useToast()
  const pedidos = useApi(pedidosService.getAll)
  const proveedores = useApi(proveedoresService.getAll)
  const [formulario, setFormulario] = useState<EstadoFormulario>(null)
  const [aEliminar, setAEliminar] = useState<Pedido | null>(null)
  const [aRecibir, setARecibir] = useState<Pedido | null>(null)
  const [recepcionDirecta, setRecepcionDirecta] = useState(false)

  // Pendientes: el más viejo primero (es el que hace más que esperamos).
  const pendientes = useMemo(
    () =>
      (pedidos.data ?? [])
        .filter((p) => p.estado === 'Pendiente')
        .sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha)),
    [pedidos.data],
  )
  const grupos = useMemo(() => agruparPorDia((pedidos.data ?? []).filter((p) => p.estado !== 'Pendiente')), [pedidos.data])

  async function guardar(datos: PedidoCreacion) {
    const editando = formulario?.pedido
    if (editando) {
      await pedidosService.update(editando.id, datos)
      toast.exito('El pedido se actualizó.')
    } else {
      await pedidosService.create(datos)
      toast.exito(`Pedido de ${formatearMoneda(datos.montoTotal)} registrado.`)
    }
    setFormulario(null)
    pedidos.recargar()
  }

  async function eliminar() {
    if (!aEliminar) return
    await pedidosService.remove(aEliminar.id)
    toast.exito('El pedido se eliminó.')
    setAEliminar(null)
    pedidos.recargar()
  }

  /** Mensaje de éxito que cuenta qué pasó con la cuenta corriente, para que no haya sorpresas. */
  function avisarRecepcion(nombreProveedor: string, resultado: RecepcionResultado) {
    const total = formatearMoneda(resultado.montoTotal)
    let detalle = 'el stock y los costos ya están actualizados.'
    if (resultado.pagoId) detalle = `factura y pago por ${total} registrados (saldo de la compra en $ 0).`
    else if (resultado.facturaId) detalle = `factura por ${total} registrada en la cuenta corriente.`
    toast.exito(`Mercadería de ${nombreProveedor} recibida: ${detalle}`)
  }

  async function recibir(recepcion: RecepcionPedido) {
    if (!aRecibir) return
    const resultado = await pedidosService.recibir(aRecibir.id, recepcion)
    avisarRecepcion(aRecibir.nombreProveedor, resultado)
    setARecibir(null)
    pedidos.recargar()
    // Las métricas del mes de cada proveedor cambian con el monto real.
    proveedores.recargar()
  }

  async function recibirDirecto(recepcion: RecepcionDirecta) {
    const resultado = await pedidosService.recepcionDirecta(recepcion)
    const nombre = proveedores.data?.find((p) => p.id === recepcion.proveedorId)?.razonSocial ?? 'el proveedor'
    avisarRecepcion(nombre, resultado)
    setRecepcionDirecta(false)
    pedidos.recargar()
    proveedores.recargar()
  }

  async function copiar(pedido: Pedido) {
    const texto = crearMensajePedidoConCantidades(
      pedido.nombreProveedor,
      pedido.items.map((i) => ({ cantidad: i.cantidadPedida, nombre: i.nombreProducto, unidad: i.unidad, nota: i.nota })),
    )
    if (await copiarAlPortapapeles(texto)) toast.exito('Mensaje copiado. Pegalo en el chat del proveedor.')
    else toast.error('No se pudo copiar al portapapeles.')
  }

  const fila = (pedido: Pedido, mostrarFecha = false) => (
    <PedidoFila
      key={pedido.id}
      pedido={pedido}
      mostrarFecha={mostrarFecha}
      onRecibir={() => setARecibir(pedido)}
      onCopiar={() => copiar(pedido)}
      onEditar={() => setFormulario({ pedido })}
      onEliminar={() => setAEliminar(pedido)}
    />
  )

  const linkArmar = (
    <Link to="/pedidos/armar" className={clasesBoton('primario')}>
      <PackagePlus className="size-4" aria-hidden />
      Armar pedido
    </Link>
  )

  let contenido
  if (pedidos.error && !pedidos.data) {
    contenido = <EstadoError mensaje={pedidos.error} onReintentar={pedidos.recargar} />
  } else if (!pedidos.data) {
    contenido = <EstadoCargando texto="Cargando pedidos..." />
  } else if (pedidos.data.length === 0) {
    contenido = (
      <EstadoVacio
        icono={ClipboardList}
        titulo="Todavía no hay pedidos"
        descripcion="Armá un pedido con los productos que te faltan, mandalo por WhatsApp y recibilo cuando llegue."
        accion={linkArmar}
      />
    )
  } else {
    contenido = (
      <div className="flex flex-col gap-8">
        {pendientes.length > 0 && (
          <section aria-labelledby="titulo-pendientes">
            <h2 id="titulo-pendientes" className={CLASE_TITULO_SECCION}>
              Por recibir ({pendientes.length})
            </h2>
            <ul className={CLASE_LISTA}>{pendientes.map((pedido) => fila(pedido, true))}</ul>
          </section>
        )}
        {grupos.map((grupo) => (
          <section key={grupo.clave} aria-label={formatearDia(grupo.pedidos[0].fecha)}>
            <h2 className={CLASE_TITULO_SECCION}>{formatearDia(grupo.pedidos[0].fecha)}</h2>
            <ul className={CLASE_LISTA}>{grupo.pedidos.map((pedido) => fila(pedido))}</ul>
          </section>
        ))}
      </div>
    )
  }

  const total = pedidos.data?.length ?? 0

  return (
    <>
      <EncabezadoPagina
        titulo="Pedidos"
        subtitulo={pedidos.data ? `${total} ${total === 1 ? 'pedido registrado' : 'pedidos registrados'}` : undefined}
        acciones={
          <>
            <Boton variante="secundario" icono={Plus} onClick={() => setFormulario({})}>
              Cargar a mano
            </Boton>
            <Boton variante="secundario" icono={PackageOpen} onClick={() => setRecepcionDirecta(true)}>
              Recepción directa
            </Boton>
            {linkArmar}
          </>
        }
      />

      {contenido}

      <Modal
        abierto={formulario !== null}
        titulo={formulario?.pedido ? 'Editar pedido' : 'Cargar pedido a mano'}
        onCerrar={() => setFormulario(null)}
      >
        {proveedores.error && !proveedores.data ? (
          <EstadoError mensaje={proveedores.error} onReintentar={proveedores.recargar} />
        ) : !proveedores.data ? (
          <EstadoCargando texto="Cargando proveedores..." />
        ) : proveedores.data.length === 0 ? (
          <EstadoVacio
            icono={Truck}
            titulo="Primero cargá un proveedor"
            descripcion="Cada pedido se le hace a un proveedor."
            accion={
              <Link to="/proveedores" className="text-sm font-medium text-acento-texto transition-colors hover:text-acento-hover">
                Ir a Proveedores
              </Link>
            }
          />
        ) : (
          <PedidoForm
            inicial={formulario?.pedido}
            proveedores={[...proveedores.data].sort((a, b) => compararTexto(a.razonSocial, b.razonSocial))}
            onGuardar={guardar}
            onCancelar={() => setFormulario(null)}
          />
        )}
      </Modal>

      <Modal
        abierto={aRecibir !== null}
        ancho="lg"
        titulo={`Recibir mercadería · ${aRecibir?.nombreProveedor ?? ''}`}
        onCerrar={() => setARecibir(null)}
      >
        {aRecibir &&
          (proveedores.error && !proveedores.data ? (
            <EstadoError mensaje={proveedores.error} onReintentar={proveedores.recargar} />
          ) : !proveedores.data ? (
            // Esperamos al proveedor para precargar bien IVA, descuento y "contra boleta".
            <EstadoCargando texto="Cargando proveedor..." />
          ) : (
            <RecepcionForm
              pedido={aRecibir}
              proveedor={proveedores.data.find((p) => p.id === aRecibir.proveedorId)}
              onConfirmar={recibir}
              onCancelar={() => setARecibir(null)}
            />
          ))}
      </Modal>

      <Modal abierto={recepcionDirecta} ancho="lg" titulo="Recepción directa (sin pedido)" onCerrar={() => setRecepcionDirecta(false)}>
        {proveedores.error && !proveedores.data ? (
          <EstadoError mensaje={proveedores.error} onReintentar={proveedores.recargar} />
        ) : !proveedores.data ? (
          <EstadoCargando texto="Cargando proveedores..." />
        ) : (
          <RecepcionDirectaForm
            proveedores={proveedores.data}
            onConfirmar={recibirDirecto}
            onCancelar={() => setRecepcionDirecta(false)}
          />
        )}
      </Modal>

      <ConfirmarDialog
        abierto={aEliminar !== null}
        titulo="Eliminar pedido"
        mensaje={
          aEliminar && (
            <>
              ¿Eliminar el pedido de <strong className="font-medium text-texto">{aEliminar.nombreProveedor}</strong> por{' '}
              <strong className="font-medium text-texto">{formatearMoneda(aEliminar.montoTotal)}</strong>? Se borra
              definitivamente y deja de contar en las métricas del mes.
              {aEliminar.estado === 'Recibido' && aEliminar.items.length > 0 && (
                <> El stock que sumó al recibirlo <strong className="font-medium text-texto">no</strong> se descuenta.</>
              )}
            </>
          )
        }
        textoConfirmar="Eliminar"
        onConfirmar={eliminar}
        onCerrar={() => setAEliminar(null)}
      />
    </>
  )
}
