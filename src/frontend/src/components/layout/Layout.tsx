// Esqueleto común de todas las pantallas. Mobile-first:
// - Celu (por defecto): encabezado arriba y barra de pestañas fija abajo, al alcance del pulgar.
// - PC (desde `md:` = 768px): barra lateral fija a la izquierda y contenido a la derecha.
// <Outlet /> es donde React Router dibuja la página actual (como @RenderBody() en un _Layout.cshtml).
import { Boxes, LogOut, UserRound } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useSesion } from '../../hooks/useSesion'
import { cerrarSesion } from '../../services'
import { Boton } from '../ui/Boton'
import { ITEMS_NAVEGACION } from './navegacion'

/** Al cerrar sesión, RutaProtegida detecta que no hay sesión y redirige al login. */
function BotonSalir() {
  return <Boton variante="fantasma" icono={LogOut} aria-label="Cerrar sesión" title="Cerrar sesión" onClick={cerrarSesion} />
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-7 place-items-center rounded-md bg-marca-500 text-zinc-950">
        <Boxes className="size-4" strokeWidth={2.25} aria-hidden />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-zinc-100">Control de Stock</span>
    </div>
  )
}

export function Layout() {
  const sesion = useSesion()

  return (
    <div className="min-h-dvh md:flex">
      {/* Barra lateral: solo PC */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-950 md:flex">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <nav aria-label="Principal" className="flex flex-col gap-0.5 px-3 py-2">
          <p className="px-2.5 pb-2 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">Menú</p>
          {ITEMS_NAVEGACION.map(({ ruta, etiqueta, icono: Icono }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end={ruta === '/'}
              className={({ isActive }) =>
                `group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-zinc-800/70 text-zinc-50' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icono
                    className={`size-4 transition-colors ${isActive ? 'text-marca-500' : 'text-zinc-500 group-hover:text-zinc-300'}`}
                    aria-hidden
                  />
                  {etiqueta}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Usuario logueado + salir, al pie de la barra lateral */}
        <div className="mt-auto flex items-center gap-2.5 border-t border-zinc-800/80 px-3 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-zinc-800 text-zinc-400">
            <UserRound className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-zinc-200">{sesion?.username}</p>
            <p className="text-[11px] text-zinc-500">{sesion?.rol}</p>
          </div>
          <BotonSalir />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Encabezado: solo celu */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-zinc-800/80 bg-zinc-950/80 px-4 backdrop-blur-md md:hidden">
          <Logo />
          <BotonSalir />
        </header>

        {/* max-w-6xl centrado: en pantallas grandes el contenido no se estira ni queda pegado a un costado.
            pb-28 en celu deja lugar para que la barra inferior no tape el final del contenido. */}
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:px-8 md:pt-10 md:pb-12 xl:px-10">
          <Outlet />
        </main>
      </div>

      {/* Barra de pestañas inferior: solo celu */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-zinc-800/80 bg-zinc-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {ITEMS_NAVEGACION.map(({ ruta, etiqueta, icono: Icono }) => (
          <NavLink
            key={ruta}
            to={ruta}
            end={ruta === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium transition-colors ${
                isActive ? 'text-zinc-50' : 'text-zinc-500'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {/* Indicador naranja sutil arriba de la pestaña activa */}
                <span
                  aria-hidden
                  className={`absolute top-0 h-0.5 w-8 rounded-full bg-marca-500 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                />
                <Icono className={`size-5 ${isActive ? 'text-marca-500' : ''}`} aria-hidden />
                {etiqueta}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
