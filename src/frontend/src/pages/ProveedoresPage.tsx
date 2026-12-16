// Pantalla de Proveedores: listado con métricas del mes, WhatsApp directo y ABM (baja lógica).
import { FileSpreadsheet, Plus, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ImportarExcelModal } from '../components/importacion/ImportarExcelModal'
import { ProveedorCard } from '../components/proveedores/ProveedorCard'
import { ProveedorForm } from '../components/proveedores/ProveedorForm'
import { Boton } from '../components/ui/Boton'
import { Buscador } from '../components/ui/Buscador'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { useApi } from '../hooks/useApi'
import { useToast } from '../hooks/useToast'
import { proveedoresService } from '../services'
import type { Proveedor, ProveedorCreacion } from '../types'
import { formatearMesAnio } from '../utils/formato'
import { coincideProveedor, compararTexto } from '../utils/texto'

type EstadoFormulario = { proveedor?: Proveedor } | null

export function ProveedoresPage() {
  const toast = useToast()
  const proveedores = useApi(proveedoresService.getAll)
  const [formulario, setFormulario] = useState<EstadoFormulario>(null)
  const [aDarDeBaja, setADarDeBaja] = useState<Proveedor | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [importando, setImportando] = useState(false)

  const ordenados = useMemo(
    () => [...(proveedores.data ?? [])].sort((a, b) => compararTexto(a.razonSocial, b.razonSocial)),
    [proveedores.data],
  )
  const visibles = ordenados.filter((p) => coincideProveedor(p, busqueda))

  async function guardar(datos: ProveedorCreacion) {
    const editando = formulario?.proveedor
    if (editando) {
      await proveedoresService.update(editando.id, datos)
      toast.exito(`"${datos.razonSocial}" se actualizó.`)
    } else {
      await proveedoresService.create(datos)
      toast.exito(`"${datos.razonSocial}" se creó.`)
    }
    setFormulario(null)
    proveedores.recargar()
  }

  async function darDeBaja() {
    if (!aDarDeBaja) return
    await proveedoresService.remove(aDarDeBaja.id)
    toast.exito(`"${aDarDeBaja.razonSocial}" se dio de baja.`)
    setADarDeBaja(null)
    proveedores.recargar()
  }

  let contenido
  if (proveedores.error && !proveedores.data) {
    contenido = <EstadoError mensaje={proveedores.error} onReintentar={proveedores.recargar} />
  } else if (!proveedores.data) {
    contenido = <EstadoCargando texto="Cargando proveedores..." />
  } else if (ordenados.length === 0) {
    contenido = (
      <EstadoVacio
        icono={Truck}
        titulo="Todavía no hay proveedores"
        descripcion="Cargá tus proveedores para asignarles productos y registrar pedidos."
        accion={
          <div className="flex flex-wrap justify-center gap-2">
            <Boton variante="secundario" icono={FileSpreadsheet} onClick={() => setImportando(true)}>
              Importar Excel
            </Boton>
            <Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo proveedor</Boton>
          </div>
        }
      />
    )
  } else {
    contenido = (
      <div className="flex flex-col gap-4">
        <Buscador
          valor={busqueda}
          onCambiar={setBusqueda}
          placeholder="Buscar por nombre o teléfono..."
          etiqueta="Buscar proveedor"
          className="sm:max-w-sm"
        />
        {visibles.length === 0 ? (
          <p className="rounded-xl border border-dashed border-borde px-4 py-8 text-center text-sm text-texto-3">
            Ningún proveedor coincide con "{busqueda.trim()}".
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibles.map((proveedor) => (
              <ProveedorCard
                key={proveedor.id}
                proveedor={proveedor}
                onEditar={() => setFormulario({ proveedor })}
                onEliminar={() => setADarDeBaja(proveedor)}
              />
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Proveedores"
        subtitulo={`Métricas de ${formatearMesAnio()}`}
        acciones={
          <>
            <Boton variante="secundario" icono={FileSpreadsheet} onClick={() => setImportando(true)}>
              Importar Excel
            </Boton>
            <Boton icono={Plus} onClick={() => setFormulario({})}>Nuevo proveedor</Boton>
          </>
        }
      />

      {contenido}

      <Modal
        abierto={formulario !== null}
        titulo={formulario?.proveedor ? 'Editar proveedor' : 'Nuevo proveedor'}
        onCerrar={() => setFormulario(null)}
        variante="panel"
      >
        <ProveedorForm inicial={formulario?.proveedor} onGuardar={guardar} onCancelar={() => setFormulario(null)} />
      </Modal>

      <ImportarExcelModal
        entidad="proveedores"
        abierto={importando}
        onCerrar={() => setImportando(false)}
        onImportado={proveedores.recargar}
      />

      <ConfirmarDialog
        abierto={aDarDeBaja !== null}
        titulo="Dar de baja proveedor"
        mensaje={
          <>
            ¿Dar de baja a <strong className="font-medium text-texto">{aDarDeBaja?.razonSocial}</strong>? Sus productos y pedidos
            dejan de aparecer en la app, pero no se borran de la base de datos.
          </>
        }
        textoConfirmar="Dar de baja"
        onConfirmar={darDeBaja}
        onCerrar={() => setADarDeBaja(null)}
      />
    </>
  )
}
