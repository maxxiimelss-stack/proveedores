// Esqueleto común de todas las pantallas. Mobile-first:
// - Celu (por defecto): encabezado arriba y barra de pestañas fija abajo, al alcance del pulgar.
// - PC (desde `md:` = 768px): barra lateral fija a la izquierda y contenido a la derecha.
// <Outlet /> es donde React Router dibuja la página actual (como @RenderBody() en un _Layout.cshtml).
import { Boxes, LogOut, UserRound } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useSesion } from '../../hooks/useSesion'
import { cerrarSesion } from '../../services'
import { Boton } from '../ui/Boton'
import { BotonTema } from '../ui/BotonTema'
import { ITEMS_NAVEGACION } from './navegacion'

/** Al cerrar sesión, RutaProtegida detecta que no hay sesión y redirige al login. */
function BotonSalir() {
  return <Boton variante="fantasma" icono={LogOut} aria-label="Cerrar sesión" title="Cerrar sesión" onClick={cerrarSesion} />
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      {/* Isotipo monocromo: cuadro claro con ícono oscuro en modo oscuro, invertido en claro. */}
      <span className="grid size-7 place-items-center rounded-md bg-primario text-sobre-primario">
        <Boxes className="size-4" strokeWidth={2} aria-hidden />
      </span>
      <span className="text-[15px] font-medium tracking-[-0.02em] text-texto">Control de Stock</span>
    </div>
  )
}

export function Layout() {
  const sesion = useSesion()

  return (
    <div className="min-h-dvh md:flex">
      {/* Barra lateral: solo PC */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-borde bg-sidebar md:flex">
        <div className="flex h-16 items-center justify-between pr-3 pl-5">
          <Logo />
          <BotonTema />
        </div>
        <nav aria-label="Principal" className="flex flex-col gap-0.5 px-3 py-2">
          <p className="etiqueta px-2.5 pb-2">Menú</p>
          {ITEMS_NAVEGACION.map(({ ruta, etiqueta, icono: Icono }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end={ruta === '/'}
              className={({ isActive }) =>
                `group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-texto/[0.06] text-texto' : 'text-texto-2 hover:bg-texto/[0.04] hover:text-texto'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icono
                    className={`size-4 transition-colors ${isActive ? 'text-texto' : 'text-texto-3 group-hover:text-texto-2'}`}
                    aria-hidden
                  />
                  {etiqueta}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Usuario logueado + salir, al pie de la barra lateral */}
        <div className="mt-auto flex items-center gap-2.5 border-t border-borde px-3 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-elevated text-texto-2">
            <UserRound className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-texto">{sesion?.username}</p>
            <p className="text-[11px] text-texto-3">{sesion?.rol}</p>
          </div>
          <BotonSalir />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Encabezado: solo celu */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-borde bg-sidebar/80 px-4 backdrop-blur-md md:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <BotonTema />
            <BotonSalir />
          </div>
        </header>

        {/* max-w-[1400px] centrado: aprovecha el ancho de los monitores grandes sin estirar las líneas de texto.
            pb-28 en celu deja lugar para que la barra inferior no tape el final del contenido. */}
        <main className="mx-auto w-full max-w-[1400px] px-4 pt-6 pb-28 sm:px-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>

      {/* Barra de pestañas inferior: solo celu */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-borde bg-sidebar/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {ITEMS_NAVEGACION.map(({ ruta, etiqueta, icono: Icono }) => (
          <NavLink
            key={ruta}
            to={ruta}
            end={ruta === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium transition-colors ${
                isActive ? 'text-texto' : 'text-texto-3'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {/* Indicador fino arriba de la pestaña activa */}
                <span
                  aria-hidden
                  className={`absolute top-0 h-px w-8 rounded-full bg-texto transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                />
                <Icono className="size-5" strokeWidth={isActive ? 2 : 1.75} aria-hidden />
                {etiqueta}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
