// Tipos de la importación desde Excel (espejo de DTOs/ImportacionDTOs.cs).

/** Qué se importa: define los endpoints (/api/productos/importar/... o /api/proveedores/importar/...). */
export type EntidadImportable = 'productos' | 'proveedores'

/** Una fila que no se importa (o que se importa con un dato descartado), con el motivo. */
export interface FilaAviso {
  fila: number
  nombre: string | null
  motivo: string
}

export interface ProductoImportado {
  fila: number
  nombre: string
  proveedor: string | null
  precioCosto: number
  unidad: string | null
  stockActual: number | null
  stockMinimo: number | null
  precioAnterior: number | null
  proveedorAnterior: string | null
  cambios: string[]
}

export interface ImportacionProductosPreview {
  nuevos: ProductoImportado[]
  actualizados: ProductoImportado[]
  sinCambios: number
  proveedoresNuevos: string[]
  omitidas: FilaAviso[]
  filasIgnoradas: number
}

export interface ProveedorImportado {
  fila: number
  razonSocial: string
  telefono: string | null
  esContraBoleta: boolean | null
  descuentoHabitual: number | null
  preciosSinIva: boolean | null
  cambios: string[]
}

export interface ImportacionProveedoresPreview {
  nuevos: ProveedorImportado[]
  actualizados: ProveedorImportado[]
  sinCambios: number
  omitidas: FilaAviso[]
  avisos: FilaAviso[]
  filasIgnoradas: number
}

export interface ResultadoImportacion {
  creados: number
  actualizados: number
  sinCambios: number
  proveedoresCreados: number
  omitidas: number
}
