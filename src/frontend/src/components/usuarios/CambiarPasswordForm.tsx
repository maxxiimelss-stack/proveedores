// Cambio de contraseña de un usuario (drawer "Cambiar contraseña").
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import type { Usuario } from '../../types'
import { validarPasswordNueva, type ErroresPassword } from '../../utils/contrasenias'
import { erroresDeCampos } from '../../utils/formularios'
import { Boton } from '../ui/Boton'
import { AvisoError } from '../ui/Estados'
import { PieFormulario } from '../ui/PieFormulario'
import { CamposPasswordNueva } from './CamposPasswordNueva'

interface CambiarPasswordFormProps {
  usuario: Usuario
  esPropio: boolean
  onGuardar: (password: string) => Promise<void>
  onCancelar: () => void
}

export function CambiarPasswordForm({ usuario, esPropio, onGuardar, onCancelar }: CambiarPasswordFormProps) {
  const [password, setPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [errores, setErrores] = useState<ErroresPassword>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (guardando) return

    const nuevosErrores = validarPasswordNueva(password, confirmacion)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await onGuardar(password)
    } catch (error) {
      setErrores(erroresDeCampos(error))
      setErrorGeneral(obtenerMensajeError(error))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-texto-2">
        {esPropio ? 'Vas a cambiar tu propia contraseña.' : 'Nueva contraseña para'}{' '}
        {!esPropio && <strong className="cifra font-medium text-texto">{usuario.username}</strong>}
        {esPropio ? ' Tu sesión actual sigue abierta.' : '. La anterior deja de funcionar en el acto.'}
      </p>

      <CamposPasswordNueva
        id="cambiar-password"
        etiqueta="Nueva contraseña"
        password={password}
        confirmacion={confirmacion}
        onPassword={setPassword}
        onConfirmacion={setConfirmacion}
        errores={errores}
        autoFocus
      />

      {errorGeneral && <AvisoError mensaje={errorGeneral} />}

      <PieFormulario>
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          Guardar contraseña
        </Boton>
      </PieFormulario>
    </form>
  )
}
