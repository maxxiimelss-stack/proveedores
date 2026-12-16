// Importar productos o proveedores desde un Excel, en dos pasos:
// 1. Elegir el archivo → el backend lo lee y devuelve una VISTA PREVIA (no guarda nada).
// 2. "Confirmar importación" → se manda el MISMO archivo y el backend aplica todo en una transacción.
import { ArrowRight, Download, FileSpreadsheet, Upload } from 'lucide-react'
import { useId, useState, type DragEvent, type ReactNode } from 'react'
import { useToast } from '../../hooks/useToast'
import { importacionService, obtenerMensajeError } from '../../services'
import type {
  EntidadImportable,
  FilaAviso,
  ImportacionProductosPreview,
  ImportacionProveedoresPreview,
  ResultadoImportacion,
} from '../../types'
import { formatearMoneda } from '../../utils/formato'
import { Boton } from '../ui/Boton'
import { clasesBadge } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'
import { Modal } from '../ui/Modal'

interface ImportarExcelModalProps {
  entidad: EntidadImportable
  abierto: boolean
  onCerrar: () => void
  /** Se llama después de confirmar con éxito (para recargar la lista). */
  onImportado: () => void
}

const TAMANIO_MAXIMO = 5 * 1024 * 1024
const EXTENSIONES = ['.xlsx', '.csv']
/** Cuántas filas de muestra se ven en cada tabla de la vista previa. */
const MUESTRA = 8

export function ImportarExcelModal({ entidad, abierto, onCerrar, onImportado }: ImportarExcelModalProps) {
  return (
    <Modal abierto={abierto} titulo={`Importar ${entidad} desde Excel`} onCerrar={onCerrar} ancho="lg">
      <ContenidoImportacion entidad={entidad} onCerrar={onCerrar} onImportado={onImportado} />
    </Modal>
  )
}

type Preview = ImportacionProductosPreview | ImportacionProveedoresPreview

const esPreviewProductos = (p: Preview): p is ImportacionProductosPreview => 'proveedoresNuevos' in p

function ContenidoImportacion({ entidad, onCerrar, onImportado }: Omit<ImportarExcelModalProps, 'abierto'>) {
  const toast = useToast()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [analizando, setAnalizando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function elegir(elegido: File | undefined) {
    if (!elegido) return
    setError(null)
    setPreview(null)

    // Chequeos rápidos en el navegador (el backend igual los repite: nunca confiar solo en el front).
    const extension = elegido.name.slice(elegido.name.lastIndexOf('.')).toLowerCase()
    if (extension === '.xls') {
      setError('El formato .xls (Excel 97-2003) no está soportado. Abrilo en Excel y usá "Guardar como" → Libro de Excel (.xlsx).')
      return
    }
    if (!EXTENSIONES.includes(extension)) {
      setError('Subí un archivo .xlsx o .csv.')
      return
    }
    if (elegido.size > TAMANIO_MAXIMO) {
      setError('El archivo pesa más de 5 MB.')
      return
    }

    setArchivo(elegido)
    setAnalizando(true)
    try {
      setPreview(await importacionService.preview(entidad, elegido))
    } catch (e) {
      setError(obtenerMensajeError(e))
      setArchivo(null)
    } finally {
      setAnalizando(false)
    }
  }

  async function confirmar() {
    if (!archivo) return
    setConfirmando(true)
    setError(null)
    try {
      const resultado = await importacionService.confirmar(entidad, archivo)
      toast.exito(resumenResultado(entidad, resultado))
      onImportado()
      onCerrar()
    } catch (e) {
      setError(obtenerMensajeError(e))
    } finally {
      setConfirmando(false)
    }
  }

  async function descargarPlantilla() {
    try {
      await importacionService.descargarPlantilla(entidad)
    } catch (e) {
      toast.error(obtenerMensajeError(e))
    }
  }

  const hayCambios = preview !== null && preview.nuevos.length + preview.actualizados.length > 0

  return (
    <div className="flex flex-col gap-5">
      {preview && archivo ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-borde bg-app px-3 py-2.5">
          <span className="flex min-w-0 items-center gap-2 text-sm text-texto">
            <FileSpreadsheet className="size-4 shrink-0 text-texto-3" aria-hidden />
            <span className="truncate">{archivo.name}</span>
          </span>
          <Boton
            variante="fantasma"
            className="h-8 px-2.5 text-[13px]"
            onClick={() => {
              setPreview(null)
              setArchivo(null)
            }}
            disabled={confirmando}
          >
            Cambiar archivo
          </Boton>
        </div>
      ) : (
        <ZonaArchivo analizando={analizando} onElegir={elegir} />
      )}

      {error && <AvisoError mensaje={error} />}

      {preview && <VistaPrevia preview={preview} />}

      <div className="flex flex-col-reverse gap-2 border-t border-borde pt-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={descargarPlantilla}
          className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-texto-2 underline-offset-4 transition-colors hover:text-texto hover:underline"
        >
          <Download className="size-3.5" aria-hidden />
          Descargar plantilla .xlsx modelo
        </button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Boton variante="secundario" onClick={onCerrar} disabled={confirmando}>
            Cancelar
          </Boton>
          <Boton onClick={confirmar} cargando={confirmando} disabled={!hayCambios || analizando}>
            Confirmar importación
          </Boton>
        </div>
      </div>
    </div>
  )
}

function ZonaArchivo({ analizando, onElegir }: { analizando: boolean; onElegir: (archivo: File | undefined) => void }) {
  const idInput = useId()
  const [arrastrando, setArrastrando] = useState(false)

  function soltar(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault() // sin esto el navegador abre el archivo en otra pestaña
    setArrastrando(false)
    if (!analizando) onElegir(e.dataTransfer.files[0])
  }

  return (
    // El <label> apunta al input: click (o Enter con el teclado sobre el input) abre el selector de archivos.
    <label
      htmlFor={idInput}
      onDragOver={(e) => {
        e.preventDefault()
        setArrastrando(true)
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={soltar}
      className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors has-[:focus-visible]:border-acento ${
        arrastrando ? 'border-texto-3 bg-elevated' : 'border-borde-fuerte hover:border-texto-3 hover:bg-elevated/50'
      } ${analizando ? 'pointer-events-none opacity-60' : ''}`}
    >
      <span className="grid size-10 place-items-center rounded-full bg-elevated">
        <Upload className={`size-5 text-texto-2 ${analizando ? 'animate-pulse' : ''}`} aria-hidden />
      </span>
      <span className="text-sm font-medium text-texto">
        {analizando ? 'Leyendo el archivo...' : 'Arrastrá el Excel acá o hacé click para elegirlo'}
      </span>
      <span className="text-xs text-texto-3">.xlsx o .csv · hasta 5 MB · se lee la primera hoja con datos</span>
      <input
        id={idInput}
        type="file"
        accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
        className="sr-only"
        disabled={analizando}
        onChange={(e) => {
          onElegir(e.target.files?.[0])
          e.target.value = '' // permite volver a elegir el mismo archivo después de corregirlo
        }}
      />
    </label>
  )
}

function VistaPrevia({ preview }: { preview: Preview }) {
  const productos = esPreviewProductos(preview)
  const cifras = [
    { etiqueta: 'Nuevos', valor: preview.nuevos.length },
    { etiqueta: 'Se actualizan', valor: preview.actualizados.length },
    { etiqueta: 'Sin cambios', valor: preview.sinCambios },
    { etiqueta: 'Omitidas', valor: preview.omitidas.length },
  ]

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-borde bg-borde sm:grid-cols-4">
        {cifras.map((c) => (
          <div key={c.etiqueta} className="bg-surface px-3 py-2.5">
            <dt className="text-xs text-texto-3">{c.etiqueta}</dt>
            <dd className="text-lg font-semibold text-texto tabular-nums">{c.valor}</dd>
          </div>
        ))}
      </dl>

      {productos && preview.proveedoresNuevos.length > 0 && (
        <Seccion titulo={`Proveedores que se crean automáticamente (${preview.proveedoresNuevos.length})`}>
          <p className="mb-2 text-xs text-texto-3">Se crean sin teléfono: lo podés completar después desde Proveedores.</p>
          <ul className="flex flex-wrap gap-1.5">
            {preview.proveedoresNuevos.map((nombre) => (
              <li key={nombre} className={clasesBadge('neutro')}>
                {nombre}
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      {preview.actualizados.length > 0 && (
        <Seccion titulo={`Se actualizan (${preview.actualizados.length})`}>
          <TablaMuestra total={preview.actualizados.length}>
            {productos ? (
              <>
                <thead>
                  <tr>
                    <Th>Producto</Th>
                    <Th derecha>Costo antes</Th>
                    <Th derecha>Después</Th>
                  </tr>
                </thead>
                <tbody>
                  {preview.actualizados.slice(0, MUESTRA).map((p) => (
                    <tr key={p.fila}>
                      <Td>
                        <span className="block truncate text-texto">{p.nombre}</span>
                        {p.cambios.some((c) => c !== 'Costo') && (
                          <span className="block truncate text-xs text-texto-3">
                            {p.cambios.includes('Proveedor') ? `${p.proveedorAnterior} → ${p.proveedor}` : p.cambios.join(', ')}
                          </span>
                        )}
                      </Td>
                      <Td derecha>
                        <span className="text-texto-3">{p.precioAnterior !== null ? formatearMoneda(p.precioAnterior) : '—'}</span>
                      </Td>
                      <Td derecha>
                        <span className="inline-flex items-center gap-1.5 font-medium text-texto">
                          <ArrowRight className="size-3 text-texto-3" aria-hidden />
                          {formatearMoneda(p.precioCosto)}
                        </span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    <Th>Proveedor</Th>
                    <Th>Cambia</Th>
                  </tr>
                </thead>
                <tbody>
                  {preview.actualizados.slice(0, MUESTRA).map((p) => (
                    <tr key={p.fila}>
                      <Td>
                        <span className="text-texto">{p.razonSocial}</span>
                      </Td>
                      <Td>
                        <span className="text-texto-2">{p.cambios.join(', ')}</span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
          </TablaMuestra>
        </Seccion>
      )}

      {preview.nuevos.length > 0 && (
        <Seccion titulo={`Nuevos (${preview.nuevos.length})`}>
          <TablaMuestra total={preview.nuevos.length}>
            <thead>
              <tr>
                <Th>{productos ? 'Producto' : 'Proveedor'}</Th>
                <Th>{productos ? 'Proveedor' : 'Teléfono'}</Th>
                {productos && <Th derecha>Costo</Th>}
              </tr>
            </thead>
            <tbody>
              {productos
                ? preview.nuevos.slice(0, MUESTRA).map((p) => (
                    <tr key={p.fila}>
                      <Td>
                        <span className="block truncate text-texto">{p.nombre}</span>
                      </Td>
                      <Td>
                        <span className="block truncate text-texto-2">{p.proveedor}</span>
                      </Td>
                      <Td derecha>
                        <span className="text-texto">{formatearMoneda(p.precioCosto)}</span>
                      </Td>
                    </tr>
                  ))
                : preview.nuevos.slice(0, MUESTRA).map((p) => (
                    <tr key={p.fila}>
                      <Td>
                        <span className="text-texto">{p.razonSocial}</span>
                      </Td>
                      <Td>
                        <span className="text-texto-2">{p.telefono ?? 'Sin teléfono'}</span>
                      </Td>
                    </tr>
                  ))}
            </tbody>
          </TablaMuestra>
        </Seccion>
      )}

      {!productos && preview.avisos.length > 0 && <ListaFilas titulo="Se importan con avisos" filas={preview.avisos} />}
      {preview.omitidas.length > 0 && <ListaFilas titulo="Filas omitidas (no se importan)" filas={preview.omitidas} />}

      {preview.nuevos.length + preview.actualizados.length === 0 && (
        <p className="rounded-lg bg-elevated px-3 py-2.5 text-sm text-texto-2">
          No hay nada para importar: todo está igual que en el sistema
          {preview.omitidas.length > 0 && ' o las filas tienen errores'}.
        </p>
      )}
      {preview.filasIgnoradas > 0 && (
        <p className="-mt-2 text-xs text-texto-3">
          Se saltearon {preview.filasIgnoradas} {preview.filasIgnoradas === 1 ? 'fila vacía o título' : 'filas vacías o títulos'} de sección.
        </p>
      )}
    </div>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[13px] font-semibold text-texto">{titulo}</h3>
      {children}
    </section>
  )
}

function TablaMuestra({ total, children }: { total: number; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-borde">
      <table className="w-full table-fixed text-sm tabular-nums [&_tbody_tr]:border-t [&_tbody_tr]:border-borde">{children}</table>
      {total > MUESTRA && (
        <p className="border-t border-borde bg-app px-3 py-2 text-xs text-texto-3">y {total - MUESTRA} más…</p>
      )}
    </div>
  )
}

const Th = ({ children, derecha }: { children: ReactNode; derecha?: boolean }) => (
  <th className={`bg-app px-3 py-2 text-xs font-medium text-texto-3 ${derecha ? 'w-28 text-right sm:w-32' : 'text-left'}`}>{children}</th>
)

const Td = ({ children, derecha }: { children: ReactNode; derecha?: boolean }) => (
  <td className={`px-3 py-2 align-top ${derecha ? 'text-right whitespace-nowrap' : 'min-w-0'}`}>{children}</td>
)

function ListaFilas({ titulo, filas }: { titulo: string; filas: FilaAviso[] }) {
  return (
    // <details> nativo: se pliega sin estado de React. Abierto de entrada solo si son pocas.
    <details open={filas.length <= 5} className="group rounded-lg border border-borde">
      <summary className="cursor-pointer list-none px-3 py-2.5 text-[13px] font-semibold text-texto select-none marker:hidden">
        <span className="mr-1.5 inline-block text-texto-3 transition-transform group-open:rotate-90">›</span>
        {titulo} ({filas.length})
      </summary>
      <ul className="max-h-56 divide-y divide-borde overflow-y-auto border-t border-borde">
        {filas.map((f) => (
          <li key={`${f.fila}-${f.motivo}`} className="flex gap-3 px-3 py-2 text-[13px]">
            <span className="w-14 shrink-0 text-texto-3 tabular-nums">Fila {f.fila}</span>
            <span className="min-w-0 text-texto-2">
              {f.nombre && <span className="font-medium text-texto">{f.nombre}: </span>}
              {f.motivo}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

function resumenResultado(entidad: EntidadImportable, r: ResultadoImportacion): string {
  const partes = [
    `${r.creados} ${r.creados === 1 ? 'creado' : 'creados'}`,
    `${r.actualizados} ${r.actualizados === 1 ? 'actualizado' : 'actualizados'}`,
  ]
  if (r.proveedoresCreados > 0) {
    partes.push(`${r.proveedoresCreados} ${r.proveedoresCreados === 1 ? 'proveedor nuevo' : 'proveedores nuevos'}`)
  }
  if (r.omitidas > 0) partes.push(`${r.omitidas} ${r.omitidas === 1 ? 'fila omitida' : 'filas omitidas'}`)
  return `Importación de ${entidad} lista: ${partes.join(', ')}.`
}
