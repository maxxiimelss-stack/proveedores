// Pantalla de Pedidos: historial del más reciente al más antiguo, agrupado por día (hora local), y ABM.
import { ClipboardList, Pencil, Plus, Trash2, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PedidoForm } from '../components/pedidos/PedidoForm'
import { Boton } from '../components/ui/Boton'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { pedidosService, proveedoresService } from '../services'
import type { Pedido, PedidoCreacion } from '../types'
import { claveDia } from '../utils/fechas'
import { formatearDia, formatearHora, formatearMoneda } from '../utils/formato'
import { compararTexto } from '../utils/texto'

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

export function PedidosPage() {
  const toast = useToast()
  const pedidos = useApi(pedidosService.getAll)
  const proveedores = useApi(proveedoresService.getAll)
  const [formulario, setFormulario] = useState<EstadoFormulario>(null)
  const [aEliminar, setAEliminar] = useState<Pedido | null>(null)

  const grupos = useMemo(() => agruparPorDia(pedidos.data ?? []), [pedidos.data])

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

  let contenido
  if (pedidos.error && !pedidos.data) {
    contenido = <EstadoError mensaje={pedidos.error} onReintentar={pedidos.recargar} />
  } else if (!pedidos.data) {
    contenido = <EstadoCargando texto="Cargando pedidos..." />
  } else if (grupos.length === 0) {
    contenido = (
      <EstadoVacio
        icono={ClipboardList}
        titulo="Todavía no hay pedidos"
        descripcion="Registrá cada compra a un proveedor para llevar el historial y las métricas del mes."
        accion={<Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo pedido</Boton>}
      />
    )
  } else {
    contenido = (
      <div className="flex flex-col gap-8">
        {grupos.map((grupo) => (
          <section key={grupo.clave} aria-label={formatearDia(grupo.pedidos[0].fecha)}>
            <h2 className="mb-2.5 px-1 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              {formatearDia(grupo.pedidos[0].fecha)}
            </h2>
            <ul className="divide-y divide-zinc-800/70 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              {grupo.pedidos.map((pedido) => (
                <li key={pedido.id} className="flex items-center gap-3 py-2.5 pr-2 pl-4 transition-colors hover:bg-zinc-800/40">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-100">{pedido.nombreProveedor}</p>
                    <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                      <time dateTime={pedido.fecha}>{formatearHora(pedido.fecha)} h</time>
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-zinc-50 tabular-nums">{formatearMoneda(pedido.montoTotal)}</p>
                  <div className="flex shrink-0">
                    <Boton
                      variante="fantasma"
                      icono={Pencil}
                      aria-label={`Editar pedido de ${pedido.nombreProveedor}`}
                      onClick={() => setFormulario({ pedido })}
                    />
                    <Boton
                      variante="fantasma"
                      icono={Trash2}
                      aria-label={`Eliminar pedido de ${pedido.nombreProveedor}`}
                      onClick={() => setAEliminar(pedido)}
                    />
                  </div>
                </li>
              ))}
            </ul>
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
        acciones={<Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo pedido</Boton>}
      />

      {contenido}

      <Modal
        abierto={formulario !== null}
        titulo={formulario?.pedido ? 'Editar pedido' : 'Nuevo pedido'}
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
              <Link to="/proveedores" className="text-sm font-medium text-marca-400 transition-colors hover:text-marca-300">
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

      <ConfirmarDialog
        abierto={aEliminar !== null}
        titulo="Eliminar pedido"
        mensaje={
          aEliminar && (
            <>
              ¿Eliminar el pedido de <strong className="font-medium text-zinc-100">{aEliminar.nombreProveedor}</strong> por{' '}
              <strong className="font-medium text-zinc-100">{formatearMoneda(aEliminar.montoTotal)}</strong>? Se borra
              definitivamente y deja de contar en las métricas del mes.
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
