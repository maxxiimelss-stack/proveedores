// Espejo de los DTOs de Productos del backend (StockControl.API/DTOs).
// ASP.NET Core serializa el JSON en camelCase: `StockActual` en C# llega como `stockActual`.

/** Lo que devuelven GET /api/productos, GET /api/productos/{id} y GET /api/productos/bajo-stock (ProductoDTO). */
export interface Producto {
  id: number
  nombre: string
  stockActual: number
  stockMinimo: number
  /** Unidad en la que se cuenta el stock y se pide por defecto ("kg", "caja"...). null = unidades sueltas. */
  unidadDefecto: string | null
  /** Costo unitario actual (decimal(18,2)). 0 = sin costo cargado. */
  precioCosto: number
  proveedorId: number
  nombreProveedor: string
  telefonoProveedor: string
}

/**
 * Body de POST /api/productos y PUT /api/productos/{id} (ProductoCreacionDTO).
 * Ojo: en el backend la propiedad se llama `ProveedorID` (con "ID" en mayúsculas),
 * a diferencia de ProductoDTO que usa `ProveedorId`. ASP.NET acepta el JSON sin
 * distinguir mayúsculas, pero la espejamos tal cual para que coincida con el DTO.
 */
export interface ProductoCreacion {
  /** Requerido, máximo 100 caracteres. */
  nombre: string
  /** Mayor o igual a 0, hasta 2 decimales (decimal(10,2)). */
  stockActual: number
  stockMinimo: number
  /** Opcional, máximo 30 caracteres. null / "" = unidades sueltas. */
  unidadDefecto: string | null
  /** Mayor o igual a 0, hasta 2 decimales. */
  precioCosto: number
  /** Requerido: id de un proveedor activo (si no, la API responde 400). */
  proveedorID: number
}

/** Body de PATCH /api/productos/{id}/stock (ActualizarStockDTO). */
export interface ActualizarStock {
  /** Solo se permite +1 o -1. La API rechaza con 400 si el stock quedaría negativo. */
  delta: 1 | -1
}

/** Límites de validación del backend, para reusarlos en los formularios. */
export const PRODUCTO_NOMBRE_MAX = 100
