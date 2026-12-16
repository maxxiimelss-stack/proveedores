// Botón Sol / Luna para cambiar entre modo claro y oscuro. Muestra el ícono del tema AL QUE se va a pasar.
import { Moon, Sun } from 'lucide-react'
import { useTema } from '../../hooks/useTema'
import { Boton } from './Boton'

export function BotonTema() {
  const { tema, alternar } = useTema()
  const etiqueta = tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  return (
    <Boton
      variante="fantasma"
      icono={tema === 'oscuro' ? Sun : Moon}
      aria-label={etiqueta}
      title={etiqueta}
      onClick={alternar}
    />
  )
}
