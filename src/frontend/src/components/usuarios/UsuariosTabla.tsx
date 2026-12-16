// Tabla compacta de usuarios: nombre (+ badge "Vos"), rol y acciones sutiles que se encienden al pasar por la fila.
import { KeyRound, Trash2, UserRound } from 'lucide-react'
import type { Usuario } from '../../types'
import { clasesBadge, CLASE_TARJETA } from '../ui/estilos'

interface UsuariosTablaProps {
  usuarios: Usuario[]
  /** Username de la sesión actual: su fila lleva el badge "Vos" y no se puede eliminar. */
  usernameActual?: string
  onCambiarPassword: (usuario: Usuario) => void
  onEliminar: (usuario: Usuario) => void
}

const BOTON_ACCION =
  'grid size-8 place-items-center rounded-md text-texto-2 transition-colors hover:bg-texto/[0.06] ' +
  'focus-visible:outline-1 focus-visible:outline-acento ' +
  // aria-disabled (y no disabled): el botón sigue recibiendo el hover, así se ve el tooltip que explica por qué.
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:hover:bg-transparent aria-disabled:hover:text-texto-2'

export function UsuariosTabla({ usuarios, usernameActual, onCambiarPassword, onEliminar }: UsuariosTablaProps) {
  // relative: sin esto, el <span sr-only> (position: absolute) del encabezado escapa del scroll horizontal
  // y ensancha TODA la página en el celu (el navegador la muestra alejada).
  return (
    <div className={`${CLASE_TARJETA} relative overflow-x-auto`}>
      {/* table-fixed: la columna Usuario toma el resto y trunca; así entra entera en un celu de 360 px sin scroll. */}
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-borde text-left">
            <th scope="col" className="etiqueta py-3 pr-3 pl-4 sm:pl-5">Usuario</th>
            <th scope="col" className="etiqueta w-[84px] px-3 py-3 sm:w-[140px]">Rol</th>
            <th scope="col" className="w-[84px] py-3 pr-3 pl-1 sm:w-[96px] sm:pr-5 sm:pl-3">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {usuarios.map((usuario) => {
            const esPropio = usuario.username === usernameActual
            return (
              <tr key={usuario.id} className="group transition-colors hover:bg-elevated/60">
                <td className="py-3 pr-3 pl-4 sm:pl-5">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-elevated text-texto-3" aria-hidden>
                      <UserRound className="size-3.5" />
                    </span>
                    <span className="cifra truncate text-[13px] text-texto" title={usuario.username}>
                      {usuario.username}
                    </span>
                    {esPropio && <span className={clasesBadge('acento')}>Vos</span>}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <span className={clasesBadge('neutro')}>{usuario.rol}</span>
                </td>
                <td className="py-3 pr-3 pl-1 sm:pr-5 sm:pl-3">
                  {/* Atenuadas en reposo; nítidas al pasar por la fila o al llegar con Tab (focus-within). */}
                  <div className="flex items-center justify-end gap-0.5 opacity-45 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      className={`${BOTON_ACCION} hover:text-texto`}
                      aria-label={`Cambiar la contraseña de ${usuario.username}`}
                      title="Cambiar contraseña"
                      onClick={() => onCambiarPassword(usuario)}
                    >
                      <KeyRound className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={`${BOTON_ACCION} hover:text-peligro`}
                      aria-label={esPropio ? 'No podés eliminar tu propio usuario' : `Eliminar a ${usuario.username}`}
                      aria-disabled={esPropio || undefined}
                      title={esPropio ? 'No podés eliminar tu propio usuario' : 'Eliminar'}
                      onClick={() => !esPropio && onEliminar(usuario)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
