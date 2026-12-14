import { useContext } from 'react'
import { ToastContext, type ToastApi } from '../components/ui/toastContext'

/** Uso: const toast = useToast(); toast.exito('Guardado.') */
export function useToast(): ToastApi {
  const contexto = useContext(ToastContext)
  if (!contexto) throw new Error('useToast() tiene que usarse dentro de <ToastProvider>.')
  return contexto
}
