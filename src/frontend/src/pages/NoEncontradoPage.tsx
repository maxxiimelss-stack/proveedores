import { MapPinOff } from 'lucide-react'
import { Link } from 'react-router'
import { EstadoVacio } from '../components/ui/Estados'

export function NoEncontradoPage() {
  return (
    <EstadoVacio
      icono={MapPinOff}
      titulo="Página no encontrada"
      descripcion="La dirección no existe o cambió."
      accion={
        <Link to="/" className="text-sm font-medium text-acento-texto transition-colors hover:text-acento-hover">
          Volver al inicio
        </Link>
      }
    />
  )
}
