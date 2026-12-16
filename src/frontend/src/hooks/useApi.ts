// Hook genérico para cargar datos de la API con sus tres estados: cargando, error y datos.
// Lo usan todas las pantallas para no repetir el mismo useState + useEffect + try/catch.
import { useCallback, useEffect, useState } from 'react'
import { obtenerMensajeError } from '../services'

interface EstadoApi<T> {
  data: T | null
  cargando: boolean
  error: string | null
}

/**
 * @param cargar Función que devuelve la promesa, ej: `productosService.getBajoStock`.
 *   Tiene que ser estable (definida fuera del componente o con useCallback):
 *   si cambia en cada render, el efecto se dispararía en loop.
 */
export function useApi<T>(cargar: () => Promise<T>) {
  const [estado, setEstado] = useState<EstadoApi<T>>({ data: null, cargando: true, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    // `cancelado` evita pisar el estado con una respuesta vieja si el componente se desmontó
    // o si se pidió recargar antes de que llegue la respuesta anterior.
    let cancelado = false

    cargar()
      .then((data) => {
        if (!cancelado) setEstado({ data, cargando: false, error: null })
      })
      .catch((error: unknown) => {
        if (!cancelado) setEstado((previo) => ({ ...previo, cargando: false, error: obtenerMensajeError(error) }))
      })

    return () => {
      cancelado = true
    }
  }, [cargar, version])

  /** Vuelve a pedir los datos (ej: botón "Reintentar" o después de guardar). */
  // El "cargando: true" se marca acá (en el evento) y no dentro del efecto, para no
  // provocar un render extra. Los datos anteriores se conservan mientras llega la respuesta.
  const recargar = useCallback(() => {
    setEstado((previo) => ({ ...previo, cargando: true, error: null }))
    setVersion((v) => v + 1)
  }, [])

  /**
   * Modifica los datos en memoria sin volver a pedirlos, ej: después de un +1 de stock
   * actualizamos solo ese producto en vez de recargar toda la lista.
   */
  const setData = useCallback((actualizar: (previo: T | null) => T | null) => {
    setEstado((previo) => ({ ...previo, data: actualizar(previo.data) }))
  }, [])

  return { ...estado, recargar, setData }
}

/** Lo que devuelve useApi<T>: para pasar el estado de una carga de un componente padre a sus hijos. */
export type ResultadoApi<T> = ReturnType<typeof useApi<T>>
