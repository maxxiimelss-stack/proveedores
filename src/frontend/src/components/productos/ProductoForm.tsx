// Formulario de alta y edición de productos (mismo componente: si viene `inicial`, es edición).
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import { PRODUCTO_NOMBRE_MAX, UNIDAD_MAX, type Producto, type ProductoCreacion, type Proveedor } from '../../types'
import { erroresDeCampos, propsAccesibles } from '../../utils/formularios'
import { UNIDADES_COMUNES } from '../../utils/unidades'
import { Boton } from '../ui/Boton'
import { PieFormulario } from '../ui/PieFormulario'
import { Campo } from '../ui/Campo'
import { CLASE_INPUT } from '../ui/estilos'
import { AvisoError } from '../ui/Estados'

interface ProductoFormProps {
  inicial?: Producto
  proveedores: Proveedor[]
  /** Si falla, el error se muestra en el formulario y el modal queda abierto para corregir. */
  onGuardar: (datos: ProductoCreacion) => Promise<void>
  onCancelar: () => void
}

type Errores = Partial<Record<keyof ProductoCreacion, string>>

const STOCK_MAX = 99_999_999.99 // límite de decimal(10,2)

/** Número >= 0 con hasta 2 decimales (columna decimal(18,2) o (10,2)). Acepta coma o punto. */
const DECIMAL_REGEX = /^\d+(\.\d{1,2})?$/

function normalizarDecimal(valor: string): string {
  return valor.trim().replace(',', '.')
}

/** El stock admite decimales (1,5 kg): hasta 2, con coma o punto. */
function validarStock(valor: string, etiqueta: string): string | undefined {
  if (valor.trim() === '') return `Ingresá el ${etiqueta}.`
  if (!DECIMAL_REGEX.test(normalizarDecimal(valor))) return `El ${etiqueta} tiene que ser un número mayor o igual a 0, con hasta 2 decimales.`
  if (Number(normalizarDecimal(valor)) > STOCK_MAX) return `El ${etiqueta} es demasiado grande.`
  return undefined
}

export function ProductoForm({ inicial, proveedores, onGuardar, onCancelar }: ProductoFormProps) {
  // En los formularios guardamos todo como string (lo que tiene el input) y convertimos al enviar.
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  // Se muestran con coma (1,5), que es como se escribe acá; normalizarDecimal la pasa a punto al enviar.
  const [stockActual, setStockActual] = useState(String(inicial?.stockActual ?? 0).replace('.', ','))
  const [stockMinimo, setStockMinimo] = useState(String(inicial?.stockMinimo ?? 0).replace('.', ','))
  const [unidad, setUnidad] = useState(inicial?.unidadDefecto ?? '')
  const [precioCosto, setPrecioCosto] = useState(inicial?.precioCosto ? String(inicial.precioCosto) : '')
  const [proveedorId, setProveedorId] = useState(
    String(inicial?.proveedorId ?? (proveedores.length === 1 ? proveedores[0].id : '')),
  )
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Mismas reglas que ProductoCreacionDTO: Required, StringLength(100), ProveedorID requerido.
  function validar(): Errores {
    const e: Errores = {}
    if (!nombre.trim()) e.nombre = 'Ingresá el nombre del producto.'
    else if (nombre.trim().length > PRODUCTO_NOMBRE_MAX) e.nombre = `Máximo ${PRODUCTO_NOMBRE_MAX} caracteres.`
    e.stockActual = validarStock(stockActual, 'stock actual')
    e.stockMinimo = validarStock(stockMinimo, 'stock mínimo')
    if (unidad.trim().length > UNIDAD_MAX) e.unidadDefecto = `Máximo ${UNIDAD_MAX} caracteres.`
    // Vacío = 0 (sin costo cargado). Si se carga, número >= 0 con hasta 2 decimales.
    if (precioCosto.trim() && !DECIMAL_REGEX.test(normalizarDecimal(precioCosto)))
      e.precioCosto = 'Ingresá un número mayor o igual a 0 con hasta 2 decimales.'
    if (!proveedorId) e.proveedorID = 'Elegí un proveedor.'
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v)) as Errores
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault() // como en un <form> de HTML, evita que el navegador recargue la página
    if (guardando) return

    const nuevosErrores = validar()
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await onGuardar({
        nombre: nombre.trim(),
        stockActual: Number(normalizarDecimal(stockActual)),
        stockMinimo: Number(normalizarDecimal(stockMinimo)),
        unidadDefecto: unidad.trim() || null,
        precioCosto: precioCosto.trim() ? Number(normalizarDecimal(precioCosto)) : 0,
        proveedorID: Number(proveedorId),
      })
    } catch (error) {
      setErrores(erroresDeCampos(error))
      setErrorGeneral(obtenerMensajeError(error))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Campo etiqueta="Nombre" htmlFor="producto-nombre" error={errores.nombre}>
        <input
          {...propsAccesibles('producto-nombre', errores.nombre)}
          className={CLASE_INPUT}
          value={nombre}
          maxLength={PRODUCTO_NOMBRE_MAX}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej: Café en grano 1kg"
          autoFocus
        />
      </Campo>

      <Campo
        etiqueta="Unidad (opcional)"
        htmlFor="producto-unidad"
        error={errores.unidadDefecto}
        ayuda="En la que contás el stock y pedís por defecto (kg, caja, atado...). Vacío = unidades sueltas."
      >
        <input
          {...propsAccesibles('producto-unidad', errores.unidadDefecto, true)}
          className={CLASE_INPUT}
          value={unidad}
          maxLength={UNIDAD_MAX}
          onChange={(e) => setUnidad(e.target.value)}
          list="producto-unidades"
          autoComplete="off"
          placeholder="Ej: kg"
        />
        <datalist id="producto-unidades">
          {UNIDADES_COMUNES.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </Campo>

      {/* type="text" + inputMode="decimal": acepta coma (teclado del celu en español) y hasta 2 decimales. */}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Stock actual" htmlFor="producto-stock" error={errores.stockActual}>
          <input
            {...propsAccesibles('producto-stock', errores.stockActual)}
            className={CLASE_INPUT}
            type="text"
            inputMode="decimal"
            value={stockActual}
            onChange={(e) => setStockActual(e.target.value)}
          />
        </Campo>
        <Campo etiqueta="Stock mínimo" htmlFor="producto-minimo" error={errores.stockMinimo}>
          <input
            {...propsAccesibles('producto-minimo', errores.stockMinimo)}
            className={CLASE_INPUT}
            type="text"
            inputMode="decimal"
            value={stockMinimo}
            onChange={(e) => setStockMinimo(e.target.value)}
          />
        </Campo>
      </div>

      <Campo
        etiqueta="Precio de costo (ARS)"
        htmlFor="producto-costo"
        error={errores.precioCosto}
        ayuda="Costo unitario actual. Cambiarlo no modifica pedidos ya registrados."
      >
        <input
          {...propsAccesibles('producto-costo', errores.precioCosto, true)}
          className={CLASE_INPUT}
          type="text"
          inputMode="decimal"
          value={precioCosto}
          onChange={(e) => setPrecioCosto(e.target.value)}
          placeholder="Ej: 4500.50"
        />
      </Campo>

      <Campo etiqueta="Proveedor" htmlFor="producto-proveedor" error={errores.proveedorID}>
        <select
          {...propsAccesibles('producto-proveedor', errores.proveedorID)}
          className={CLASE_INPUT}
          value={proveedorId}
          onChange={(e) => setProveedorId(e.target.value)}
        >
          <option value="">Elegí un proveedor...</option>
          {proveedores.map((p) => (
            <option key={p.id} value={p.id}>
              {p.razonSocial}
            </option>
          ))}
        </select>
      </Campo>

      {errorGeneral && <AvisoError mensaje={errorGeneral} />}

      <PieFormulario>
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          {inicial ? 'Guardar cambios' : 'Crear producto'}
        </Boton>
      </PieFormulario>
    </form>
  )
}
