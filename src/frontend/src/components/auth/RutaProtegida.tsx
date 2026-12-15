// Guardia de rutas: si no hay sesión, manda al login recordando a dónde quería ir el usuario.
// Es el equivalente en el cliente al [Authorize] del backend (que es el que realmente protege los datos).
import { Navigate, Outlet, useLocation } from 'react-router'
import { useSesion } from '../../hooks/useSesion'

export function RutaProtegida() {
  const sesion = useSesion()
  const ubicacion = useLocation()

  if (!sesion) {
    const destino = ubicacion.pathname + ubicacion.search
    return <Navigate to="/login" replace state={{ desde: destino }} />
  }

  return <Outlet />
}
