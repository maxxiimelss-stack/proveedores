// El "contrato" de los toasts. Se comparte por Context, que es la inyección de dependencias de React:
// <ToastProvider> registra la implementación (como builder.Services.AddSingleton<IToast, Toast>())
// y cualquier componente la pide con useToast() (como recibir IToast por constructor).
import { createContext } from 'react'

export interface ToastApi {
  exito: (mensaje: string) => void
  error: (mensaje: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)
