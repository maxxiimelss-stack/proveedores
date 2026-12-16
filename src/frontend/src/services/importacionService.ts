// Importación desde Excel en dos pasos: preview (no guarda nada) → confirmar (mismo archivo, guarda todo).
import type {
  EntidadImportable,
  ImportacionProductosPreview,
  ImportacionProveedoresPreview,
  ResultadoImportacion,
} from '../types'
import { descargarArchivo, subirArchivo } from './apiClient'

type PreviewDe<E extends EntidadImportable> = E extends 'productos' ? ImportacionProductosPreview : ImportacionProveedoresPreview

export const importacionService = {
  preview: <E extends EntidadImportable>(entidad: E, archivo: File) =>
    subirArchivo<PreviewDe<E>>(`/${entidad}/importar/preview`, archivo),

  confirmar: (entidad: EntidadImportable, archivo: File) =>
    subirArchivo<ResultadoImportacion>(`/${entidad}/importar/confirmar`, archivo),

  descargarPlantilla: (entidad: EntidadImportable) =>
    descargarArchivo(`/${entidad}/importar/plantilla`, `plantilla-${entidad}.xlsx`),
}
