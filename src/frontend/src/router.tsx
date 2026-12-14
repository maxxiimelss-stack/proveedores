// Tabla de rutas de la app: qué componente se muestra para cada URL.
// Es el equivalente a app.MapControllers() + los [Route(...)] de los controllers, pero del lado del cliente:
// el navegador nunca pide /productos al servidor, React Router cambia la pantalla sin recargar.
import { createBrowserRouter } from 'react-router'
import { Layout } from './components/layout/Layout'
import { InicioPage } from './pages/InicioPage'
import { NoEncontradoPage } from './pages/NoEncontradoPage'
import { PedidosPage } from './pages/PedidosPage'
import { ProductosPage } from './pages/ProductosPage'
import { ProveedoresPage } from './pages/ProveedoresPage'

export const router = createBrowserRouter([
  {
    // Ruta "padre" sin URL propia: dibuja el Layout y adentro (en <Outlet />) la página hija.
    element: <Layout />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'productos', element: <ProductosPage /> },
      { path: 'proveedores', element: <ProveedoresPage /> },
      { path: 'pedidos', element: <PedidosPage /> },
      { path: '*', element: <NoEncontradoPage /> },
    ],
  },
])
