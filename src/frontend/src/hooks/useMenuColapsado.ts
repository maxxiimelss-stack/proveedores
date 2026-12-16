// Preferencia "menú lateral colapsado" (solo PC), recordada en este navegador.
import { useState } from 'react'

const CLAVE = 'menuColapsado'

function leer(): boolean {
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false // localStorage bloqueado (modo privado estricto): menú expandido
  }
}

export function useMenuColapsado() {
  // Inicializador perezoso: lee localStorage UNA vez al montar, no en cada render.
  const [colapsado, setColapsado] = useState(leer)

  function alternar() {
    setColapsado((previo) => {
      const nuevo = !previo
      try {
        localStorage.setItem(CLAVE, nuevo ? '1' : '0')
      } catch {
        // Sin localStorage la preferencia dura hasta recargar: no es grave.
      }
      return nuevo
    })
  }

  return { colapsado, alternar }
}
