// Única fuente de verdad del menú: la usan la barra lateral (PC) y la barra inferior (celu).
import { ClipboardList, House, Package, Truck, Users, type LucideIcon } from 'lucide-react'

export interface ItemNavegacion {
  ruta: string
  etiqueta: string
  icono: LucideIcon
}

export const ITEMS_NAVEGACION: ItemNavegacion[] = [
  { ruta: '/', etiqueta: 'Inicio', icono: House },
  { ruta: '/productos', etiqueta: 'Productos', icono: Package },
  { ruta: '/proveedores', etiqueta: 'Proveedores', icono: Truck },
  { ruta: '/pedidos', etiqueta: 'Pedidos', icono: ClipboardList },
  { ruta: '/usuarios', etiqueta: 'Usuarios', icono: Users },
]
