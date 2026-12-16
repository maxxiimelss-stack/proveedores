// Barra lateral de PC, colapsable: expandida (240 px, íconos + textos) o en modo "rail" (68 px, solo íconos).
// Animación: solo cambia el ANCHO (transition-[width]); los textos no se mueven, se desvanecen
// (opacity) y quedan recortados (overflow-hidden + whitespace-nowrap), así nada salta ni se parte en dos líneas.
// Truco de alineación: cada ícono queda centrado en x = 34 px en los DOS estados (68 / 2), por eso
// al colapsar los íconos no se desplazan: el panel simplemente se "cierra" sobre ellos.
import { LogOut, PanelLeftClose, PanelLeftOpen, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { useMenuColapsado } from '../../hooks/useMenuColapsado'
import { useSesion } from '../../hooks/useSesion'
import { cerrarSesion } from '../../services'
import { Boton } from '../ui/Boton'
import { BotonTema } from '../ui/BotonTema'
import { Isotipo } from './Logo'
import { ITEMS_NAVEGACION } from './navegacion'

/** Clases para los textos que se desvanecen al colapsar. */
const desvanecer = (colapsado: boolean) =>
  `overflow-hidden whitespace-nowrap transition-opacity duration-200 ${colapsado ? 'opacity-0' : 'opacity-100 delay-75'}`

const BOTON_ICONO =
  'grid size-9 shrink-0 place-items-center rounded-lg text-texto-3 transition-colors hover:bg-texto/[0.05] hover:text-texto ' +
  'focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-acento'

export function BarraLateral() {
  const sesion = useSesion()
  const { colapsado, alternar } = useMenuColapsado()

  return (
    <aside
      // z-20: los tooltips del modo rail salen por fuera de la barra y tienen que quedar sobre el contenido.
      className={`sticky top-0 z-20 hidden h-dvh shrink-0 flex-col border-r border-borde bg-sidebar transition-[width] duration-200 ease-in-out md:flex ${
        colapsado ? 'w-[68px]' : 'w-60'
      }`}
    >
      {/* Encabezado: isotipo + nombre + botón para colapsar. Colapsado, el isotipo mismo es el botón para abrir. */}
      <div className="flex h-16 shrink-0 items-center gap-2 overflow-hidden px-4">
        {colapsado ? (
          <ConTooltip texto="Expandir menú" visible>
            <button type="button" onClick={alternar} aria-label="Expandir menú" aria-expanded={false} className={`group/logo relative ${BOTON_ICONO}`}>
              {/* El isotipo se convierte en el ícono de "abrir" al pasar el mouse (como en Linear). */}
              <span className="transition-opacity group-hover/logo:opacity-0 group-focus-visible/logo:opacity-0">
                <Isotipo />
              </span>
              <PanelLeftOpen
                className="absolute size-4 opacity-0 transition-opacity group-hover/logo:opacity-100 group-focus-visible/logo:opacity-100"
                aria-hidden
              />
            </button>
          </ConTooltip>
        ) : (
          <>
            <span className="grid size-9 shrink-0 place-items-center">
              <Isotipo />
            </span>
            <span className={`min-w-0 flex-1 text-[15px] font-medium tracking-[-0.02em] text-texto ${desvanecer(colapsado)}`}>
              Control de Stock
            </span>
            <button
              type="button"
              onClick={alternar}
              aria-label="Colapsar menú"
              aria-expanded
              title="Colapsar menú"
              className={`-mr-1 ${BOTON_ICONO}`}
            >
              <PanelLeftClose className="size-4" aria-hidden />
            </button>
          </>
        )}
      </div>

      <nav aria-label="Principal" className="flex flex-col gap-0.5 px-4 py-2">
        <p aria-hidden={colapsado} className={`etiqueta px-2.5 pb-2 ${desvanecer(colapsado)}`}>
          Menú
        </p>
        {ITEMS_NAVEGACION.map(({ ruta, etiqueta, icono: Icono }) => (
          <ConTooltip key={ruta} texto={etiqueta} visible={colapsado}>
            <NavLink
              to={ruta}
              end={ruta === '/'}
              className={({ isActive }) =>
                `group flex h-9 w-full items-center gap-3 overflow-hidden rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:outline-1 focus-visible:outline-acento ${
                  isActive ? 'bg-texto/[0.06] text-texto' : 'text-texto-2 hover:bg-texto/[0.04] hover:text-texto'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icono
                    className={`size-4 shrink-0 transition-colors ${isActive ? 'text-texto' : 'text-texto-3 group-hover:text-texto-2'}`}
                    aria-hidden
                  />
                  {/* El texto sigue siendo el nombre accesible del link aunque esté invisible (rail). */}
                  <span className={`min-w-0 ${desvanecer(colapsado)}`}>{etiqueta}</span>
                </>
              )}
            </NavLink>
          </ConTooltip>
        ))}
      </nav>

      {/* Pie: usuario + tema + salir. Colapsado, los botones se apilan centrados. */}
      <div
        className={`mt-auto flex border-t border-borde px-4 py-3 ${
          colapsado ? 'flex-col items-center gap-1' : 'items-center gap-1'
        }`}
      >
        <ConTooltip texto={`${sesion?.username ?? ''} · ${sesion?.rol ?? ''}`} visible={colapsado}>
          <span className="grid size-9 shrink-0 place-items-center">
            <span className="grid size-8 place-items-center rounded-full bg-elevated text-texto-2">
              <UserRound className="size-4" aria-hidden />
            </span>
          </span>
        </ConTooltip>
        {!colapsado && (
          <div className={`ml-1.5 min-w-0 flex-1 ${desvanecer(colapsado)}`}>
            <p className="truncate text-sm font-medium text-texto">{sesion?.username}</p>
            <p className="text-[11px] text-texto-3">{sesion?.rol}</p>
          </div>
        )}
        <BotonTema />
        <Boton variante="fantasma" icono={LogOut} aria-label="Cerrar sesión" title="Cerrar sesión" onClick={cerrarSesion} />
      </div>
    </aside>
  )
}

/**
 * Tooltip discreto a la derecha (solo en modo rail). Va como HERMANO del link, no adentro: el link
 * recorta su contenido (overflow-hidden) y lo cortaría. aria-hidden porque el nombre ya lo lee el link.
 */
function ConTooltip({ texto, visible, children }: { texto: string; visible: boolean; children: ReactNode }) {
  return (
    <div className="group/tip relative flex">
      {children}
      {visible && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-full z-30 ml-3 -translate-x-1 -translate-y-1/2 rounded-md border border-borde bg-elevated px-2 py-1 text-xs font-medium whitespace-nowrap text-texto opacity-0 shadow-lg shadow-sombra transition-[opacity,translate] duration-150 group-hover/tip:translate-x-0 group-hover/tip:opacity-100 group-has-[:focus-visible]/tip:translate-x-0 group-has-[:focus-visible]/tip:opacity-100"
        >
          {texto}
        </span>
      )}
    </div>
  )
}
