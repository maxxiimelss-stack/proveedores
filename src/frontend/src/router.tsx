// Tabla de rutas de la app: qué componente se muestra para cada URL.
// Es el equivalente a app.MapControllers() + los [Route(...)] de los controllers, pero del lado del cliente:
// el navegador nunca pide /productos al servidor, React Router cambia la pantalla sin recargar.
import { createBrowserRouter } from 'react-router'
import { RutaProtegida } from './components/auth/RutaProtegida'
import { Layout } from './components/layout/Layout'
import { ArmarPedidoPage } from './pages/ArmarPedidoPage'
import { CuentaCorrientePage } from './pages/CuentaCorrientePage'
import { InicioPage } from './pages/InicioPage'
import { LoginPage } from './pages/LoginPage'
import { NoEncontradoPage } from './pages/NoEncontradoPage'
import { PedidosPage } from './pages/PedidosPage'
import { ProductosPage } from './pages/ProductosPage'
import { ProveedoresPage } from './pages/ProveedoresPage'
import { UsuariosPage } from './pages/UsuariosPage'

export const router = createBrowserRouter([
  // Única ruta pública, sin el Layout (sin menú).
  { path: 'login', element: <LoginPage /> },
  {
    // Todo lo de adentro exige sesión (como un [Authorize] a nivel de controller).
    element: <RutaProtegida />,
    children: [
      {
        // Ruta "padre" sin URL propia: dibuja el Layout y adentro (en <Outlet />) la página hija.
        element: <Layout />,
        children: [
          { index: true, element: <InicioPage /> },
          { path: 'productos', element: <ProductosPage /> },
          { path: 'proveedores', element: <ProveedoresPage /> },
          // Ruta con parámetro, como [HttpGet("{id:int}")]: el id se lee con useParams() en la página.
          { path: 'proveedores/:id/cuenta-corriente', element: <CuentaCorrientePage /> },
          { path: 'pedidos', element: <PedidosPage /> },
          // Acepta ?proveedorId=5 para llegar con el proveedor ya elegido (desde las alertas de bajo stock).
          { path: 'pedidos/armar', element: <ArmarPedidoPage /> },
          { path: 'usuarios', element: <UsuariosPage /> },
          { path: '*', element: <NoEncontradoPage /> },
        ],
      },
    ],
  },
])
