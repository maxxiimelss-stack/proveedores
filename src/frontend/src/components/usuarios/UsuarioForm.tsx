// Alta de usuario (drawer "Nuevo usuario").
import { useState, type FormEvent } from 'react'
import { obtenerMensajeError } from '../../services'
import { USUARIO_MENSAJE, USUARIO_REGEX, type UsuarioCreacion } from '../../types'
import { validarPasswordNueva, type ErroresPassword } from '../../utils/contrasenias'
import { erroresDeCampos, propsAccesibles } from '../../utils/formularios'
import { Boton } from '../ui/Boton'
import { Campo } from '../ui/Campo'
import { AvisoError } from '../ui/Estados'
import { CLASE_INPUT } from '../ui/estilos'
import { PieFormulario } from '../ui/PieFormulario'
import { CamposPasswordNueva } from './CamposPasswordNueva'

interface UsuarioFormProps {
  onGuardar: (datos: UsuarioCreacion) => Promise<void>
  onCancelar: () => void
}

type Errores = ErroresPassword & { username?: string }

export function UsuarioForm({ onGuardar, onCancelar }: UsuarioFormProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  function validar(): Errores {
    const e: Errores = validarPasswordNueva(password, confirmacion)
    if (!username.trim()) e.username = 'Ingresá el nombre de usuario.'
    else if (!USUARIO_REGEX.test(username.trim())) e.username = USUARIO_MENSAJE
    return e
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (guardando) return

    const nuevosErrores = validar()
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await onGuardar({ username: username.trim(), password })
    } catch (error) {
      setErrores(erroresDeCampos(error))
      setErrorGeneral(obtenerMensajeError(error))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Campo etiqueta="Usuario" htmlFor="usuario-nuevo-username" error={errores.username} ayuda="Sin espacios. Es el nombre con el que va a ingresar.">
        <input
          {...propsAccesibles('usuario-nuevo-username', errores.username, true)}
          className={CLASE_INPUT}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Ej: juan.perez"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={50}
          autoFocus
        />
      </Campo>

      <CamposPasswordNueva
        id="usuario-nuevo"
        etiqueta="Contraseña"
        password={password}
        confirmacion={confirmacion}
        onPassword={setPassword}
        onConfirmacion={setConfirmacion}
        errores={errores}
      />

      <p className="text-xs leading-relaxed text-texto-3">Todos los usuarios tienen los mismos permisos: pueden ver y modificar todo, incluidos otros usuarios.</p>

      {errorGeneral && <AvisoError mensaje={errorGeneral} />}

      <PieFormulario>
        <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando}>
          Crear usuario
        </Boton>
      </PieFormulario>
    </form>
  )
}
