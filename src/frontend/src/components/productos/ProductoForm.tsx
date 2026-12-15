// Formulario de alta y edición de productos (mismo componente: si viene `inicial`, es edición).
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import { PRODUCTO_NOMBRE_MAX, type Producto, type ProductoCreacion, type Proveedor } from '../../types'
import { erroresDeCampos, propsAccesibles } from '../../utils/formularios'
import { Boton } from '../ui/Boton'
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

const INT_MAX = 2_147_483_647 // límite de un int de C#

function validarEntero(valor: string, etiqueta: string): string | undefined {
  if (valor.trim() === '') return `Ingresá el ${etiqueta}.`
  const numero = Number(valor)
  if (!Number.isInteger(numero) || numero < 0) return `El ${etiqueta} tiene que ser un número entero mayor o igual a 0.`
  if (numero > INT_MAX) return `El ${etiqueta} es demasiado grande.`
  return undefined
}

/** Costo con hasta 2 decimales (la columna es decimal(18,2)). Acepta coma o punto. */
const COSTO_REGEX = /^\d+(\.\d{1,2})?$/

function normalizarDecimal(valor: string): string {
  return valor.trim().replace(',', '.')
}

export function ProductoForm({ inicial, proveedores, onGuardar, onCancelar }: ProductoFormProps) {
  // En los formularios guardamos todo como string (lo que tiene el input) y convertimos al enviar.
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [stockActual, setStockActual] = useState(String(inicial?.stockActual ?? 0))
  const [stockMinimo, setStockMinimo] = useState(String(inicial?.stockMinimo ?? 0))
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
    e.stockActual = validarEntero(stockActual, 'stock actual')
    e.stockMinimo = validarEntero(stockMinimo, 'stock mínimo')
    // Vacío = 0 (sin costo cargado). Si se carga, número >= 0 con hasta 2 decimales.
    if (precioCosto.trim() && !COSTO_REGEX.test(normalizarDecimal(precioCosto)))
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
        stockActual: Number(stockActual),
        stockMinimo: Number(stockMinimo),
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

      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Stock actual" htmlFor="producto-stock" error={errores.stockActual}>
          <input
            {...propsAccesibles('producto-stock', errores.stockActual)}
            className={CLASE_INPUT}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={stockActual}
            onChange={(e) => setStockActual(e.target.value)}
          />
        </Campo>
        <Campo etiqueta="Stock mínimo" htmlFor="producto-minimo" error={errores.stockMinimo}>
          <input
            {...propsAccesibles('producto-minimo', errores.stockMinimo)}
            className={CLASE_INPUT}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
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

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          {inicial ? 'Guardar cambios' : 'Crear producto'}
        </Boton>
      </div>
    </form>
  )
}
