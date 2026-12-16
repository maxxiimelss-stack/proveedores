// Pantalla de Usuarios: gestión interna de cuentas (no hay registro público). Todos son administradores.
import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Boton } from '../components/ui/Boton'
import { ConfirmarDialog } from '../components/ui/ConfirmarDialog'
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina'
import { EstadoCargando, EstadoError, EstadoVacio } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { CambiarPasswordForm } from '../components/usuarios/CambiarPasswordForm'
import { UsuarioForm } from '../components/usuarios/UsuarioForm'
import { UsuariosTabla } from '../components/usuarios/UsuariosTabla'
import { useApi } from '../hooks/useApi'
import { useSesion } from '../hooks/useSesion'
import { useToast } from '../hooks/useToast'
import { obtenerMensajeError, usuariosService } from '../services'
import type { Usuario, UsuarioCreacion } from '../types'

export function UsuariosPage() {
  const toast = useToast()
  const sesion = useSesion()
  const usuarios = useApi(usuariosService.getAll)
  const [creando, setCreando] = useState(false)
  const [cambiandoPassword, setCambiandoPassword] = useState<Usuario | null>(null)
  const [aEliminar, setAEliminar] = useState<Usuario | null>(null)

  const cantidad = usuarios.data?.length
  const subtitulo = cantidad === undefined ? 'Cuentas con acceso al sistema' : `${cantidad} ${cantidad === 1 ? 'cuenta activa' : 'cuentas activas'}`

  async function crear(datos: UsuarioCreacion) {
    await usuariosService.create(datos)
    toast.exito(`Se creó el usuario "${datos.username}".`)
    setCreando(false)
    usuarios.recargar()
  }

  async function cambiarPassword(password: string) {
    if (!cambiandoPassword) return
    await usuariosService.cambiarPassword(cambiandoPassword.id, password)
    toast.exito(`Se cambió la contraseña de "${cambiandoPassword.username}".`)
    setCambiandoPassword(null)
  }

  async function eliminar() {
    if (!aEliminar) return
    try {
      await usuariosService.remove(aEliminar.id)
      toast.exito(`Se eliminó el usuario "${aEliminar.username}".`)
    } catch (error) {
      // Ej: era el último usuario, o alguien lo borró desde otra sesión.
      toast.error(obtenerMensajeError(error))
    }
    setAEliminar(null)
    usuarios.recargar()
  }

  let contenido
  if (usuarios.error && !usuarios.data) {
    contenido = <EstadoError mensaje={usuarios.error} onReintentar={usuarios.recargar} />
  } else if (!usuarios.data) {
    contenido = <EstadoCargando texto="Cargando usuarios..." />
  } else if (usuarios.data.length === 0) {
    contenido = <EstadoVacio icono={Users} titulo="No hay usuarios" descripcion="Creá una cuenta para que alguien más pueda ingresar." />
  } else {
    contenido = (
      <UsuariosTabla
        usuarios={usuarios.data}
        usernameActual={sesion?.username}
        onCambiarPassword={setCambiandoPassword}
        onEliminar={setAEliminar}
      />
    )
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        subtitulo={subtitulo}
        acciones={
          <Boton icono={Plus} onClick={() => setCreando(true)}>
            Nuevo usuario
          </Boton>
        }
      />

      {/* Tabla angosta: son pocas columnas, a lo ancho de la pantalla quedaría vacía. */}
      <div className="max-w-3xl">{contenido}</div>

      <Modal abierto={creando} titulo="Nuevo usuario" onCerrar={() => setCreando(false)} variante="panel">
        <UsuarioForm onGuardar={crear} onCancelar={() => setCreando(false)} />
      </Modal>

      <Modal abierto={cambiandoPassword !== null} titulo="Cambiar contraseña" onCerrar={() => setCambiandoPassword(null)} variante="panel">
        {cambiandoPassword && (
          <CambiarPasswordForm
            usuario={cambiandoPassword}
            esPropio={cambiandoPassword.username === sesion?.username}
            onGuardar={cambiarPassword}
            onCancelar={() => setCambiandoPassword(null)}
          />
        )}
      </Modal>

      <ConfirmarDialog
        abierto={aEliminar !== null}
        titulo="Eliminar usuario"
        mensaje={
          <>
            ¿Eliminar a <strong className="font-medium text-texto">{aEliminar?.username}</strong>? Va a perder el acceso en el acto. Esta
            acción no se puede deshacer.
          </>
        }
        textoConfirmar="Eliminar"
        onConfirmar={eliminar}
        onCerrar={() => setAEliminar(null)}
      />
    </>
  )
}
