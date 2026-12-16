// Esqueleto común de todas las pantallas. Mobile-first:
// - Celu (por defecto): encabezado arriba y barra de pestañas fija abajo, al alcance del pulgar.
// - PC (desde `md:` = 768px): barra lateral fija y colapsable a la izquierda (BarraLateral) y contenido a la derecha.
// <Outlet /> es donde React Router dibuja la página actual (como @RenderBody() en un _Layout.cshtml).
import { LogOut } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { cerrarSesion } from '../../services'
import { Boton } from '../ui/Boton'
import { BotonTema } from '../ui/BotonTema'
import { BarraLateral } from './BarraLateral'
import { Logo } from './Logo'
import { ITEMS_NAVEGACION } from './navegacion'

/** Al cerrar sesión, RutaProtegida detecta que no hay sesión y redirige al login. */
function BotonSalir() {
  return <Boton variante="fantasma" icono={LogOut} aria-label="Cerrar sesión" title="Cerrar sesión" onClick={cerrarSesion} />
}

export function Layout() {
  return (
    <div className="min-h-dvh md:flex">
      {/* Barra lateral colapsable: solo PC */}
      <BarraLateral />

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
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-borde bg-sidebar/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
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
