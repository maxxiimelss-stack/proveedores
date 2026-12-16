// Pantalla de ingreso. Vive fuera del Layout (sin menú) y es la única ruta pública.
import { Boxes, Eye, EyeOff, LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Boton } from '../components/ui/Boton'
import { Campo } from '../components/ui/Campo'
import { CLASE_INPUT } from '../components/ui/estilos'
import { AvisoError } from '../components/ui/Estados'
import { useSesion } from '../hooks/useSesion'
import { obtenerMensajeError } from '../services'
import { authService } from '../services/authService'

interface EstadoNavegacion {
  desde?: string
}

export function LoginPage() {
  const sesion = useSesion()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  // Solo rutas internas: evita redirigir a otro sitio si alguien manipula el state.
  const desde = (ubicacion.state as EstadoNavegacion | null)?.desde
  const destino = desde?.startsWith('/') && !desde.startsWith('//') ? desde : '/'

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ingresando, setIngresando] = useState(false)

  // Ya logueado (ej: entró a /login a mano): directo a la app.
  if (sesion && !ingresando) return <Navigate to={destino} replace />

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (ingresando) return
    if (!username.trim() || !password) {
      setError('Ingresá usuario y contraseña.')
      return
    }

    setIngresando(true)
    setError(null)
    try {
      await authService.login({ username: username.trim(), password })
      navegar(destino, { replace: true })
    } catch (e) {
      setError(obtenerMensajeError(e))
      setPassword('')
      setIngresando(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      {/* Halo naranja muy sutil detrás de la tarjeta */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-acento/[0.06] blur-3xl"
      />

      <main className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-acento text-sobre-acento shadow-lg shadow-acento/20">
            <Boxes className="size-6" strokeWidth={2.25} aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-texto">Control de Stock</h1>
          <p className="mt-1 text-sm text-texto-3">Ingresá para continuar</p>
        </div>

        <form
          onSubmit={enviar}
          noValidate
          className="flex flex-col gap-4 rounded-xl border border-borde bg-surface shadow-sm shadow-sombra p-5 sm:p-6"
        >
          <Campo etiqueta="Usuario" htmlFor="login-usuario">
            <input
              id="login-usuario"
              className={CLASE_INPUT}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={50}
              autoFocus
            />
          </Campo>

          <Campo etiqueta="Contraseña" htmlFor="login-password">
            <div className="relative">
              <input
                id="login-password"
                className={`${CLASE_INPUT} pr-10`}
                type={verPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                maxLength={100}
              />
              <button
                type="button"
                onClick={() => setVerPassword((v) => !v)}
                aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={verPassword}
                className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-texto-3 transition-colors hover:text-texto focus-visible:outline-2 focus-visible:outline-acento"
              >
                {verPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </button>
            </div>
          </Campo>

          {error && <AvisoError mensaje={error} />}

          <Boton type="submit" icono={LogIn} cargando={ingresando} className="mt-1 h-10 w-full">
            Ingresar
          </Boton>
        </form>
      </main>
    </div>
  )
}
