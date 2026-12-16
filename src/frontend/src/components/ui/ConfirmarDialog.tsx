// Modal de confirmación para acciones destructivas (eliminar, dar de baja).
import { useState, type ReactNode } from 'react'
import { obtenerMensajeError } from '../../services'
import { Boton } from './Boton'
import { AvisoError } from './Estados'
import { Modal } from './Modal'

interface ConfirmarDialogProps {
  abierto: boolean
  titulo: string
  mensaje: ReactNode
  textoConfirmar: string
  /** Si la promesa falla, el error se muestra dentro del modal y este queda abierto. */
  onConfirmar: () => Promise<void>
  onCerrar: () => void
}

export function ConfirmarDialog({ abierto, titulo, onCerrar, ...resto }: ConfirmarDialogProps) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCerrar}>
      <Contenido onCerrar={onCerrar} {...resto} />
    </Modal>
  )
}

function Contenido({ mensaje, textoConfirmar, onConfirmar, onCerrar }: Omit<ConfirmarDialogProps, 'abierto' | 'titulo'>) {
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirmar() {
    if (procesando) return
    setProcesando(true)
    setError(null)
    try {
      await onConfirmar()
    } catch (e) {
      setError(obtenerMensajeError(e))
    } finally {
      setProcesando(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm leading-relaxed text-texto-2">{mensaje}</div>
      {error && <AvisoError mensaje={error} />}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Boton variante="secundario" onClick={onCerrar} disabled={procesando}>
          Cancelar
        </Boton>
        <Boton variante="peligro" onClick={confirmar} cargando={procesando}>
          {textoConfirmar}
        </Boton>
      </div>
    </div>
  )
}
